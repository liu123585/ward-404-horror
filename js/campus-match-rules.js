// Campus pickup-game house rules. This module has no rendering, input, or DOM
// dependencies. The caller supplies shot timing and the defender's actual contest.
export const MATCH_TARGET = 11;
export const MATCH_CAP = 15;
export const SHOT_CLOCK = 12;
const isSide = side => side === 'player' || side === 'npc';
const other = side => side === 'npc' ? 'player' : 'npc';
const unit = (v, fallback = 0) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
const terminal = phase => phase === 'complete' || phase === 'cancelled';
const winning = (score, side) =>
  score[side] >= MATCH_CAP || (score[side] >= MATCH_TARGET && score[side] - score[other(side)] >= 2);
function scoreFor(game, side, points) {
  game.score[side] = Math.min(MATCH_CAP, game.score[side] + points);
  if (winning(game.score, side)) {
    game.winner = side;
    game.phase = 'complete';
  }
}
function snapshot(game) {
  return Object.freeze({
    ...game, score: Object.freeze({...game.score}),
    last: game.last && Object.freeze({...game.last}),
  });
}
function event(game, type, fields = {}) {
  game.last = {type, ...fields};
  return Object.freeze({...game.last});
}
function cancel(game) {
  if (terminal(game.phase)) return null;
  game.phase = 'cancelled';
  return event(game, 'cancel');
}

export function basketballShotChance({ outsideArc = false, accuracy, contest } = {}) {
  const timing = unit(accuracy, .5);
  const pressure = unit(contest);
  const base = outsideArc ? .10 : .24;
  return Math.max(.025, Math.min(.98, base + .77*timing - pressure*(.24+.17*timing)));
}
export function createBasketballMatch({first = 'player', random} = {}) {
  let seed = 0x43504d31;
  const roll = typeof random === 'function' ? random : () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  };
  const game = {
    sport:'basketball', phase:'check', score:{player:0,npc:0},
    possession:isSide(first) ? first : 'player', seconds:SHOT_CLOCK,
    winner:null,last:null,
  };
  function check(actor) {
    if (game.phase !== 'check' || actor !== game.possession) return null;
    game.phase = 'live';
    return event(game,'check',{actor});
  }
  function restart(actor) {
    game.possession = other(actor);
    game.seconds = SHOT_CLOCK;
    game.phase = 'check';
  }
  function turnover(actor, reason = 'turnover') {
    if (game.phase !== 'live' || actor !== game.possession) return null;
    restart(actor);
    return event(game,reason,{actor,next:game.possession});
  }
  function tick(dt) {
    if (game.phase !== 'live' || !Number.isFinite(dt) || dt <= 0) return null;
    game.seconds = Math.max(0,game.seconds-dt);
    if (game.seconds === 0) return turnover(game.possession,'clock');
    return null;
  }
  function shoot(actor,{outsideArc=false,accuracy,contest,made} = {}) {
    if (game.phase !== 'live' || actor !== game.possession) return null;
    const timing=unit(accuracy,.5), pressure=unit(contest);
    const chance=basketballShotChance({outsideArc,accuracy:timing,contest:pressure});
    const hit=typeof made === 'boolean' ? made : unit(roll(),1) < chance;
    const points=hit ? (outsideArc ? 2 : 1) : 0;
    if (points) scoreFor(game,actor,points);
    if (!game.winner) restart(actor);
    return event(game,'shot',{actor,made:hit,points,accuracy:timing,contest:pressure,chance,
      timing:timing>=.86?'excellent':timing>=.56?'good':'off',
      defense:pressure>=.66?'tight':pressure>=.28?'contested':'open',
      next:game.winner ? null : game.possession,winner:game.winner});
  }
  return Object.freeze({get state(){return snapshot(game);},check,tick,shoot,turnover,cancel:()=>cancel(game)});
}

export function createBadmintonMatch({first='player'} = {}) {
  const game={
    sport:'badminton',phase:'serve',score:{player:0,npc:0},server:isSide(first)?first:'player',
    serviceSide:'right',endsSwapped:false,winner:null,last:null,
  };
  function serve(actor) {
    if(game.phase !== 'serve' || actor !== game.server) return null;
    game.phase='rally';
    return event(game,'serve',{actor,side:game.serviceSide});
  }
  function rally(winner) {
    if(game.phase !== 'rally' || !isSide(winner)) return null;
    scoreFor(game,winner,1);
    const swap=!game.endsSwapped && game.score[winner]>=6;
    if(swap) game.endsSwapped=true;
    if(!game.winner) {
      game.server=winner;
      game.serviceSide=game.score[winner]%2?'left':'right';
      game.phase='serve';
    }
    return event(game,'rally',{actor:winner,points:1,swap,server:game.winner?null:game.server,
      serviceSide:game.winner?null:game.serviceSide,winner:game.winner});
  }
  return Object.freeze({get state(){return snapshot(game);},serve,rally,cancel:()=>cancel(game)});
}

// Campus tennis is a standalone singles tiebreak, rather than a full set.
// Service order is 1–2–2 and players change ends after each six total points.
export function createTennisTiebreak({first='player'} = {}) {
  const starter=isSide(first)?first:'player';
  const game={
    sport:'tennis',phase:'serve',score:{player:0,npc:0},server:starter,
    serviceSide:'right',endsSwapped:false,pointsPlayed:0,faults:0,winner:null,last:null,
  };
  function serve(actor) {
    if(game.phase!=='serve'||actor!==game.server)return null;
    game.phase='rally';
    return event(game,'serve',{actor,side:game.serviceSide});
  }
  function finishPoint(side) {
    ++game.score[side]; ++game.pointsPlayed;
    game.faults=0;
    const n=game.pointsPlayed,swap=n%6===0;
    if(game.score[side]>=7&&game.score[side]-game.score[other(side)]>=2) {
      game.phase='complete';game.winner=side;
    } else {
      game.phase='serve';
      game.server=Math.floor((n+1)/2)%2?other(starter):starter;
      game.serviceSide=n%2?'left':'right';
      if(swap)game.endsSwapped=!game.endsSwapped;
    }
    return {actor:side,points:1,swap:swap&&!game.winner,winner:game.winner,
      server:game.winner?null:game.server,serviceSide:game.winner?null:game.serviceSide};
  }
  function fault(actor) {
    if(game.phase!=='serve'||actor!==game.server)return null;
    if(++game.faults===1)return event(game,'fault',{actor,secondServe:true});
    return event(game,'doubleFault',finishPoint(other(actor)));
  }
  function rally(side) {
    return game.phase==='rally'&&isSide(side)?event(game,'rally',finishPoint(side)):null;
  }
  return Object.freeze({get state(){return snapshot(game);},serve,fault,rally,cancel:()=>cancel(game)});
}

// Alternate hands through a low crossover every second bounce. The hand
// and ball consume the same phase; a switch happens at ground contact.
export function dribbleCycle(seconds,tempo=2.1){
  const phase=seconds*tempo,beat=Math.floor(phase),u=phase-beat;
  const side=(Math.floor(beat/2)%2)?-1:1;
  const f=beat%2?Math.max(0,Math.min(1,(u-.22)/.56)):0;
  const lateral=side*(1-2*f*f*(3-2*f)),cut=4*f*(1-f);
  return {bounce:1-(1-Math.abs(2*u-1))**2,hand:lateral<0?-1:1,lateral,cut};
}
