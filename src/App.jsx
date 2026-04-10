import { useGame } from './context/GameContext.jsx';
import { PHASES, REVEAL_SUB, CALL_SUB, HR_SUB } from './game/constants.js';
import Overlay from './components/Overlay.jsx';

import SetupView         from './views/SetupView.jsx';
import RevealLobbyView   from './views/RevealLobbyView.jsx';
import RoleCardView      from './views/RoleCardView.jsx';
import DiscussionView    from './views/DiscussionView.jsx';
import CallLobbyView     from './views/CallLobbyView.jsx';
import ThreatView        from './views/ThreatView.jsx';
import PowerView         from './views/PowerView.jsx';
import PowerResultView   from './views/PowerResultView.jsx';
import HighRiskVoteView  from './views/HighRiskVoteView.jsx';
import ResolutionView    from './views/ResolutionView.jsx';
import RoundResultsView  from './views/RoundResultsView.jsx';
import FinalVoteView     from './views/FinalVoteView.jsx';
import GameOverView      from './views/GameOverView.jsx';

function ActiveView() {
  const { state } = useGame();
  const { phase, revealSubPhase, callSubPhase, hrSubPhase } = state.round;

  switch (phase) {
    case PHASES.SETUP:
      return <SetupView />;

    case PHASES.REVEAL:
      return revealSubPhase === REVEAL_SUB.CARD
        ? <RoleCardView />
        : <RevealLobbyView />;

    case PHASES.DISCUSSION:
      return <DiscussionView />;

    case PHASES.CALL:
      switch (callSubPhase) {
        case CALL_SUB.THREAT:        return <ThreatView />;
        case CALL_SUB.POWER:         return <PowerView />;
        case CALL_SUB.POWER_RESULT:  return <PowerResultView />;
        default:                     return <CallLobbyView />;
      }

    case PHASES.HR_VOTE:
      return <HighRiskVoteView />;

    case PHASES.RESOLUTION:
      return <ResolutionView />;

    case PHASES.RESULTS:
      return <RoundResultsView />;

    case PHASES.FINAL_VOTE:
      return <FinalVoteView />;

    case PHASES.GAME_OVER:
      return <GameOverView />;

    default:
      return <SetupView />;
  }
}

export default function App() {
  return (
    <div className="app">
      <Overlay />
      <ActiveView />
    </div>
  );
}
