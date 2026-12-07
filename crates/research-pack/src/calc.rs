//! Port of `research/assets/calculations.mjs`.

#[derive(Clone, Debug)]
pub struct Scenario {
    pub turns: f64,
    pub context_k: f64,
    pub output_k: f64,
}

#[derive(Clone, Debug)]
pub struct LongContext {
    pub threshold_tokens: f64,
    pub comparison: String,
    pub input_multiplier: f64,
    pub cache_read_multiplier: f64,
    pub cache_write_multiplier: f64,
    pub output_multiplier: f64,
}

#[derive(Clone, Debug)]
pub struct CostModel {
    pub input: f64,
    pub cache_read: f64,
    pub cache_write: f64,
    pub output: f64,
    pub context_tokens: f64,
    pub max_output_tokens: Option<f64>,
    pub minimum_cache_tokens: f64,
    pub long_context: Option<LongContext>,
}

#[derive(Clone, Debug)]
pub struct CostEstimate {
    pub valid: bool,
    pub reason: String,
    pub input_tokens: f64,
    pub output_tokens: f64,
    pub cache_read_tokens: f64,
    pub cache_write_tokens: f64,
    pub max_input_tokens: f64,
    pub uncached: f64,
    pub cached: f64,
    pub long_steps: u32,
}

const REASON_STEPS: &str = "Choose a whole number of steps and non-negative text amounts.";
const REASON_OUTPUT: &str = "This answer size exceeds the model\u{2019}s published output limit. Reduce the answer size.";
const REASON_CONTEXT: &str = "This scenario exceeds the model\u{2019}s context limit\u{2014}the amount it can handle at once. Reduce the background text, number of steps, or answer size.";

fn blank(reason: &str) -> CostEstimate {
    CostEstimate {
        valid: false,
        reason: reason.to_string(),
        input_tokens: 0.0,
        output_tokens: 0.0,
        cache_read_tokens: 0.0,
        cache_write_tokens: 0.0,
        max_input_tokens: 0.0,
        uncached: 0.0,
        cached: 0.0,
        long_steps: 0,
    }
}

fn js_is_integer(n: f64) -> bool {
    n.is_finite() && n.fract() == 0.0
}

/// JavaScript `value || 1`: zero and NaN fall back to 1.
fn js_or_one(value: f64) -> f64 {
    if value == 0.0 || value.is_nan() {
        1.0
    } else {
        value
    }
}

fn js_or_zero(value: f64) -> f64 {
    if value == 0.0 || value.is_nan() {
        0.0
    } else {
        value
    }
}

pub fn estimate_cost(scenario: Scenario, model: &CostModel) -> CostEstimate {
    let n = scenario.turns;
    let c = scenario.context_k * 1000.0;
    let o = scenario.output_k * 1000.0;
    if !js_is_integer(n) || n < 1.0 || !c.is_finite() || c < 0.0 || !o.is_finite() || o < 0.0 {
        return blank(REASON_STEPS);
    }

    let max_input_tokens = c + (n - 1.0) * o;
    if let Some(max_out) = model.max_output_tokens {
        let present = max_out != 0.0 && !max_out.is_nan();
        if present && o > max_out {
            return blank(REASON_OUTPUT);
        }
    }
    if max_input_tokens + o > model.context_tokens {
        return blank(REASON_CONTEXT);
    }

    let mut input_tokens = 0.0;
    let mut output_tokens = 0.0;
    let mut cache_read_tokens = 0.0;
    let mut cache_write_tokens = 0.0;
    let mut uncached = 0.0;
    let mut cached = 0.0;
    let mut long_steps = 0u32;
    let min_cache = js_or_zero(model.minimum_cache_tokens);
    let steps = n as u64;

    for step in 0..steps {
        let j = step as f64;
        let prompt = c + j * o;
        let (long, input_m, read_m, write_m, output_m) = match &model.long_context {
            Some(band) => {
                let long = if band.comparison == ">=" {
                    prompt >= band.threshold_tokens
                } else {
                    prompt > band.threshold_tokens
                };
                if long {
                    (
                        true,
                        js_or_one(band.input_multiplier),
                        js_or_one(band.cache_read_multiplier),
                        js_or_one(band.cache_write_multiplier),
                        js_or_one(band.output_multiplier),
                    )
                } else {
                    (false, 1.0, 1.0, 1.0, 1.0)
                }
            }
            None => (false, 1.0, 1.0, 1.0, 1.0),
        };
        let input_rate = model.input * input_m;
        let output_rate = model.output * output_m;
        let read_rate = model.cache_read * read_m;
        let write_rate = model.cache_write * write_m;
        let previous = if j == 0.0 { 0.0 } else { c + (j - 1.0) * o };
        let read = if previous >= min_cache { previous } else { 0.0 };
        let fresh = prompt - read;
        uncached += (prompt * input_rate + o * output_rate) / 1_000_000.0;
        cached += (fresh * write_rate + read * read_rate + o * output_rate) / 1_000_000.0;
        input_tokens += prompt;
        output_tokens += o;
        cache_read_tokens += read;
        cache_write_tokens += fresh;
        if long {
            long_steps += 1;
        }
    }

    CostEstimate {
        valid: true,
        reason: String::new(),
        input_tokens,
        output_tokens,
        cache_read_tokens,
        cache_write_tokens,
        max_input_tokens,
        uncached,
        cached,
        long_steps,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reference_model() -> CostModel {
        CostModel {
            input: 2.0,
            cache_read: 0.5,
            cache_write: 2.0,
            output: 6.0,
            context_tokens: 500_000.0,
            max_output_tokens: None,
            minimum_cache_tokens: 0.0,
            long_context: Some(LongContext {
                threshold_tokens: 200_000.0,
                comparison: ">=".into(),
                input_multiplier: 2.0,
                cache_read_multiplier: 2.0,
                cache_write_multiplier: 2.0,
                output_multiplier: 2.0,
            }),
        }
    }

    fn near(actual: f64, expected: f64) {
        assert!(
            (actual - expected).abs() < 1e-10,
            "{actual} != {expected}"
        );
    }

    #[test]
    fn eight_steps_count_repeated_input_and_skip_first_cache_hit() {
        let result = estimate_cost(
            Scenario {
                turns: 8.0,
                context_k: 24.0,
                output_k: 2.0,
            },
            &reference_model(),
        );
        assert!(result.valid);
        assert_eq!(result.input_tokens, 248_000.0);
        assert_eq!(result.output_tokens, 16_000.0);
        assert_eq!(result.cache_read_tokens, 210_000.0);
        assert_eq!(result.cache_write_tokens, 38_000.0);
        near(result.uncached, 0.592);
        near(result.cached, 0.277);
    }

    #[test]
    fn cache_writing_can_cost_more_for_one_step() {
        let mut model = reference_model();
        model.cache_write = 2.5;
        let result = estimate_cost(
            Scenario {
                turns: 1.0,
                context_k: 24.0,
                output_k: 2.0,
            },
            &model,
        );
        assert!(result.valid);
        assert_eq!(result.cache_read_tokens, 0.0);
        near(result.uncached, 0.06);
        near(result.cached, 0.072);
    }

    #[test]
    fn later_request_crosses_the_price_boundary() {
        let result = estimate_cost(
            Scenario {
                turns: 2.0,
                context_k: 198.0,
                output_k: 2.0,
            },
            &reference_model(),
        );
        assert!(result.valid);
        assert_eq!(result.long_steps, 1);
        near(result.uncached, 1.232);
        near(result.cached, 0.638);
    }

    #[test]
    fn strict_and_inclusive_context_bands_differ() {
        let model = reference_model();
        let inclusive = estimate_cost(
            Scenario {
                turns: 1.0,
                context_k: 200.0,
                output_k: 2.0,
            },
            &model,
        );
        let mut exclusive_model = model;
        if let Some(band) = exclusive_model.long_context.as_mut() {
            band.comparison = ">".into();
        }
        let exclusive = estimate_cost(
            Scenario {
                turns: 1.0,
                context_k: 200.0,
                output_k: 2.0,
            },
            &exclusive_model,
        );
        assert_eq!(inclusive.long_steps, 1);
        assert_eq!(exclusive.long_steps, 0);
    }

    #[test]
    fn impossible_context_explains_instead_of_pricing() {
        let result = estimate_cost(
            Scenario {
                turns: 24.0,
                context_k: 260.0,
                output_k: 12.0,
            },
            &reference_model(),
        );
        assert!(!result.valid);
        assert!(
            result.reason.contains("context limit"),
            "{}",
            result.reason
        );
    }
}
