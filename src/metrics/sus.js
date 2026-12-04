// The 10 standard System Usability Scale (SUS) statements in order (Brooke, 1996).
export const SUS_ITEMS = [
  "I think that I would like to use this system frequently.",
  "I found the system unnecessarily complex.",
  "I thought the system was easy to use.",
  "I think that I would need the support of a technical person to be able to use this system.",
  "I found the various functions in this system were well integrated.",
  "I thought there was too much inconsistency in this system.",
  "I would imagine that most people would learn to use this system very quickly.",
  "I found the system very cumbersome to use.",
  "I felt very confident using the system.",
  "I needed to learn a lot of things before I could get going with this system.",
];

// Computes the standard 0-to-100 SUS score from 10 integer answers (each 1 to 5).
export function scoreSus(answers) {
  if (!Array.isArray(answers) || answers.length !== 10) {
    throw new Error("SUS requires exactly 10 answers.");
  }

  let total = 0;
  for (let i = 0; i < 10; i += 1) {
    const value = answers[i];
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error("Each SUS answer must be an integer from 1 to 5.");
    }
    const isOddItem = i % 2 === 0;
    total += isOddItem ? value - 1 : 5 - value;
  }

  return total * 2.5;
}
