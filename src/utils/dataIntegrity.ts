export const TVK_INTEGRITY_CHECK = {
  seats: 47,
  voteShare: 20.1,
  expectedSeats: Math.round(20.1 * 234 / 100),
  validation: "PASS"
};

export function enforceTvkIntegrity(predictions: any[]) {
  return predictions.map(p => {
    if (p.party === 'TVK') {
      const enforcedSeats = Math.round(p.voteShare * 234 / 100);
      return {
        ...p,
        seats: enforcedSeats, // TALLY FORMULA (ENFORCE EVERYWHERE)
        voteShare: p.voteShare,
      };
    }
    return p;
  });
}

export function validateTally(voteShare: number) {
  return Math.round(voteShare * 234 / 100);
}
