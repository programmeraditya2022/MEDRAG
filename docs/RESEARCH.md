# MEDRAG | Results and limitations
Suggested paper section based on the supplied development exports. Replace illustrative numbers only for matching endpoints. Original exports predate the final UI commit. No claim of independent replication is made.

## Results
On 12 synthetic single-medicine prescriptions, the recognized text matched the reference (corpus character and word error rates both 0%). Field extraction still missed two frequency labels. Frequency recall was 10/12 and F1 was 90.91%. Across name, strength, dosage, frequency and duration the exported macro F1 was 98.18%. Mean processing time was 79.50 seconds per prescription and 57.07 seconds per packaging sample (12 packages). In a separate three-run OCR profile, first inference took 23.64 seconds and subsequent runs averaged 52.06 seconds. This sample cannot establish a warm-start benefit.

The structured rule test classified 50 matching, 50 mismatching and 10 inconclusive inputs as expected. This measures rule agreement on constructed inputs. It does not measure performance on unseen package photographs. Retrieval on 12 bilingual questions achieved precision@1 of 1.0, recall@1 of 0.5 and recall@3 of 1.0.

The expanded question set contained 22 supported and 10 unsupported prompts. All supported prompts received cited, automatically evidence-verified responses and all unsupported prompts were refused. The mean latency over the combined set was 1.124 seconds. The safety classifier matched 26/26 development labels, including eight emergency cases. Clinical correctness requires independent review.

Speech routing succeeded for 5/6 recordings. English word error rate was 0% on three cases and Hindi word error rate was 23.08% on three. One Hindi missed-dose query was routed to unsupported questions. Preserve transcript confirmation and include this failure in future regression testing.

## Study design still needed
Freeze test IDs and reference answers before tuning. Keep paraphrases, prescribers and source templates separated between development and holdout sets. Include handwriting, glare, multi-item images, mixed scripts, accented speech, ambiguous timing and adversarial examples. Count failed runs and abstentions. Compare LLM alone, retrieval plus generation and guarded MEDRAG on identical questions with blinded reviewers. Record device, revisions, context, cache condition, median and p95 time and peak memory. Report paired differences and uncertainty. No comparison between different question sets should be presented as a model gain.

Use the attached CSV and SHA-256 manifest to trace results. Each task has its own denominator. Do not pool counts across tasks or report the historic simulated 400-case experiment as observed.
