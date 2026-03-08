import tvkConfigData from '../../../models/tvk_consolidated/tvk_config.json';
import { validateTally } from '../utils/dataIntegrity';

let cachedConfig: any = null;
let lastFetch = 0;

export async function fetchTvkConfig() {
  const now = Date.now();
  // cache 30s refresh
  if (cachedConfig && now - lastFetch < 30000) {
    return cachedConfig;
  }
  
  cachedConfig = tvkConfigData.tvk_official;
  lastFetch = now;
  
  // validate
  const validSeats = validateTally(cachedConfig.predictions.voteShare);
  if (cachedConfig.predictions.seats !== validSeats) {
    cachedConfig.predictions.seats = validSeats;
  }
  
  return cachedConfig;
}
