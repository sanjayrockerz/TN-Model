import { PartyPrediction } from './modelService';

export class ElectionValidator {
  validateTally(parties: PartyPrediction[]) {
    const totalVote = Math.round(parties.reduce((sum, p) => sum + p.voteShare, 0));
    const totalSeats = parties.reduce((sum, p) => sum + p.seats, 0);

    let corruptionMessage = "";

    if (totalVote > 100) {
      corruptionMessage += `DATA CORRUPTION: Vote total exceeded 100% (${totalVote}%). `;
    }
    
    if (totalSeats !== 234) {
      corruptionMessage += `DATA CORRUPTION: Seat total must equal 234 (Currently ${totalSeats}). `;
    }

    if (corruptionMessage) {
      console.error(corruptionMessage);
      throw new Error(corruptionMessage);
    }

    // Vote-to-seat efficiency check
    parties.forEach(p => {
      if (p.party === "Others") return; // Others typically do not match traditional efficiency math
      
      const expectedSeats = Math.round(p.voteShare * 2.34);
      if (Math.abs(p.seats - expectedSeats) > 10) {
        console.warn(`${p.party}: Vote-seat mismatch detected. Expected ~${expectedSeats}, but model assigned ${p.seats}`);
      }
    });

    return true;
  }
}

export const modelValidator = new ElectionValidator();
