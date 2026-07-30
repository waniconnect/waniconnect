import { installHistoryDebug } from './historyDebug';

// Side-effect entry: must be the first import in src/index.js so patches
// apply before createBrowserRouter touches history.
installHistoryDebug();
