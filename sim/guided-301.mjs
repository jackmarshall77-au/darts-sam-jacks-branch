// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// A two-player 301 warm-up. Play each independent sequence to checkout,
// then use only visits taken before the first checkout and the extra-turn cap.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import x01, { checkout } from '../web/games/x01.js';
import { rng } from '../web/board.js';
import { aimPoint, botLevel, throwAt } from '../web/bot.js';
import { fit, session } from './doubles-calibration.mjs';
import { csv } from './sports-report.mjs';

const targets = new Map();
// Follow the X01 bot's intended bed. Cache by score and darts in hand
// because the guide needs the aim before each throw, including after misses.
export function guide(score, left) {
  const key = score*4+left;
  if (!targets.has(key)) {
    const route = score>180 ? null : checkout(score,left) ?? checkout(score,3);
    const aim = route?.[0] ?? {seg:20,mult:3};
    const finishing = route?.length===1 || (route?.length===2 && aim.mult===1 && aim.seg!==25);
    targets.set(key,{aim,finishing});
  }
  return targets.get(key);
}

export function play(level, seed, start=301, history) {
  const opts = {start,in:'straight',out:'double',legs:1,sets:1,maxDarts:0};
  const s = {...x01.init(1,opts),opts,current:0};
  const random=rng(seed), skill=botLevel(level), visits=[];
  while(s.winner==null){
    if(visits.length>=500) throw Error('X01 did not finish at seed '+seed);
    s.turn=[];
    s.note=null;
    s.turnOver=false;
    x01.turnStart(s);
    const visit=[];
    while(s.turn.length<3 && !s.turnOver && s.winner==null){
      const {aim,finishing}=guide(s.score[0],3-s.turn.length);
      const [x,y]=aimPoint(aim);
      const d=throwAt(aim,finishing?skill.finish:skill.spread,random);
      visit.push({aim,d,finishing,x:d.x-x,y:d.y-y});
      s.turn.push(d);
      x01.dart(s,d);
    }
    visits.push(visit);
    history?.push({ points:s.points[0], darts:s.thrown[0] });
  }
  return visits;
}

// The opening player wins ties in visit count. The other player gets
// three visits from that moment, with no additional catch-up visit.
export function limits(first, second, extra=3) {
  return first<=second ? [first,Math.min(second,first-1+extra)]
    : [Math.min(first,second+extra),second];
}

export function measure(visits,n){
  const darts=visits.slice(0,n).flat();
  const scoring=darts.filter(d=>!d.finishing), finishing=darts.filter(d=>d.finishing);
  return {rating:fit(scoring,finishing), darts:darts.length,
    double:darts.some(d=>d.aim.mult===2), done:n===visits.length};
}

export function trials(samples=2000,seed=700001){
  if(!Number.isInteger(samples)||samples<2||samples%2) throw Error('Use an even number of games');
  const levels=[1,3,5,8,12], rows=[];
  for(const [ai,a] of levels.entries()) for(const b of levels.slice(ai)){
    const results=[[],[]], lengths=[], extraVisits=[], completed=[0,0,0];
    for(let i=0;i<samples;i++){
      const base=seed+i*2;
      const players=[play(a,base),play(b,base+1)];
      const order=i%2?[1,0]:[0,1];
      const counts=extra=>{
        const n=limits(players[order[0]].length,players[order[1]].length,extra);
        return order.map(j=>n[j]);
      };
      const stop=counts(0), end=counts(3);
      for (const extra of [1,2,3]) {
        if (counts(extra).every((n,j)=>n===players[j].length)) completed[extra-1]++;
      }
      lengths.push(end[0]+end[1]);
      extraVisits.push(end[0]+end[1]-stop[0]-stop[1]);
      for(const [p,level] of [a,b].entries()){
        const after=measure(players[p],end[p]);
        const before=measure(players[p],stop[p]);
        const fixed=session(level,base+p).ratings;
        results[p].push({...after,before:before.rating,baseline:fixed.adaptive24,
          fixedDarts:fixed.initial>=7?24:15,level});
      }
    }
    const median=xs=>xs.slice().sort((x,y)=>x-y)[Math.floor((xs.length-1)/2)];
    const groups=a===b?[results.flat()]:results;
    for(const [p,group] of groups.entries()){
      const pct=f=>+(100*group.filter(f).length/group.length).toFixed(2);
      rows.push({level:p?b:a,opponent:p?a:b,seed,games:samples,
        fixedExact:pct(r=>r.baseline===r.level),beforeExact:pct(r=>r.before===r.level),
        guidedExact:pct(r=>r.rating===r.level),fixedClose:pct(r=>Math.abs(r.baseline-r.level)<=1),
        guidedClose:pct(r=>Math.abs(r.rating-r.level)<=1),finished:pct(r=>r.done),
        triedDouble:pct(r=>r.double),fixedDarts:median(group.map(r=>r.fixedDarts)),
        guidedDarts:median(group.map(r=>r.darts)),short:pct(r=>r.darts<15),
        bothAfterOne:100*completed[0]/samples,bothAfterTwo:100*completed[1]/samples,
        bothFinished:100*completed[2]/samples,
        totalVisits:median(lengths),extraVisits:median(extraVisits)});
    }
  }
  return rows;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=trials();
  writeFileSync(process.argv[2]??'BAL-301.csv',csv(rows));
  console.table(rows);
}
