// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Compare the same guest's nine bull throws with one quarter or a full
// Aussie Rules match. Keep the estimator open to all 15 possible ratings.
import { LEVELS, aimPoint, botLevel, throwAt } from '../web/bot.js';
import { rng } from '../web/board.js';
import footy from '../web/games/aussieRules.js';
import { estimate } from './bull-calibration.mjs';
import { leg } from './handicap.mjs';

export function errorComponents(goal, dart) {
  const [x,y] = aimPoint({seg:goal,mult:3});
  const radius = Math.hypot(x,y);
  return [(dart.x*y-dart.y*x)/radius, (dart.x*x+dart.y*y)/radius-radius];
}

// Each measured axis supplies one independent Gaussian residual in the
// scoring model. Keep the compressed surround positions as seen on screen.
function fit(residuals, fitted = 0) {
  const squared = residuals.reduce((n,v)=>n+v*v,0);
  const cost = s => (residuals.length-fitted)*Math.log(s.spread)+squared/(2*s.spread**2);
  return LEVELS.reduce((a,b)=>cost(a)<cost(b)?a:b).level;
}

export function warmup(level, seed, single=false) {
  const skill = botLevel(level), random = rng(seed);
  const bull = Array.from({length:9},()=>throwAt({seg:25,mult:2},skill.spread,random));
  const start = bull.flatMap(d=>[d.x,d.y]);
  const full=[], sideways=[];
  let quarter;
  // Each player gets three throws per quarter regardless of the other
  // player's score. Only the guest's coordinates are needed.
  for(let round=1;round<=4;round++){
    const state={round};
    const goal=footy.highlights(state).find(h=>h.tone==='goal').seg;
    for(let i=0;i<3;i++){
      const d=single ? throwAt({seg:goal,mult:1},skill.spread,random) : footy.bot(state,skill,random);
      const [across,along]=errorComponents(goal,d);
      full.push(across,along);
      sideways.push(across);
    }
    if(round===1) quarter=fit([...start,...full]);
  }
  // Allow one consistent preferred depth anywhere along the goal wedge.
  const depths=full.filter((_,i)=>i%2===1);
  const mean=depths.reduce((n,v)=>n+v,0)/depths.length;
  const centred=[...sideways,...depths.map(d=>d-mean)];
  const control=rng(seed);
  const bull21=Array.from({length:21},()=>throwAt({seg:25,mult:2},skill.spread,control));
  return { bull:estimate(bull), bull12:estimate(bull21.slice(0,12)), bull15:estimate(bull21.slice(0,15)),
    bull21:estimate(bull21), quarter, footy:fit(full), combined:fit([...start,...full]),
    centred:fit([...start,...centred],1), centredOnly:fit(centred,1),
    wedge:fit([...start,...sideways]), wedgeOnly:fit(sideways), known:level };
}

export function experiment(policies, samples=1000, seed=300001, variants = {
  treble: (level,base)=>warmup(level,base),
  single: (level,base)=>warmup(level,base,true),
}) {
  if (!Number.isSafeInteger(samples) || samples<2 || samples%2 || !Number.isInteger(seed) ||
      seed<0 || seed+samples*12>2**32) throw Error('Choose an even sample count and valid seed range');
  const levels=[3,4,5,6], results=[];
  for (const guest of levels) {
    const sessions=Array.from({length:samples},(_,i)=>{
      const base=seed+3*((guest-3)*samples+i);
      const ratings=Object.entries(variants).map(([name,run])=>[name,run(guest,base)]);
      return {base, cache:new Map(), ratings};
    });
    for(const regular of levels){
      const totals=new Map();
      for(const [i,session] of sessions.entries()){
        function play(level,start,out,seat){
          const key=[level,start,out,seat].join('/');
          if(!session.cache.has(key)) session.cache.set(key,leg(level,start,out,session.base+seat).visits);
          return session.cache.get(key);
        }
        for (const [aim,ratings] of session.ratings) for(const [method,assigned] of Object.entries(ratings)){
          const p=policies.get([Math.min(assigned,regular),Math.max(assigned,regular)].join('/'));
          if(!p) throw Error('Missing BAL-01B policy');
          const lower=assigned<=regular;
          const a=play(guest,lower?p.start:p.other,lower?p.out:'double',1);
          const b=play(regular,lower?p.other:p.start,lower?'double':p.out,2);
          const key=aim+'/'+method;
          if(!totals.has(key)) totals.set(key,{guest,regular,aim,method,samples,seed,exact:0,withinOne:0,
            absoluteError:0,corrected:0,spoiled:0,wins:0});
          const r=totals.get(key);
          const error=Math.abs(guest-assigned);
          r.exact+=+(error===0);
          r.withinOne+=+(error<=1);
          r.absoluteError+=error;
          r.corrected+=+(ratings.bull!==guest && !error);
          r.spoiled+=+(ratings.bull===guest && error>0);
          r.wins+=+(a<b || (a===b && i%2===0));
        }
      }
      for(const row of totals.values()){
        const target=totals.get(row.aim+'/known').wins;
        results.push({...row,referenceWins:target,gapPoints:100*Math.abs(row.wins-target)/samples});
      }
    }
  }
  return results;
}
