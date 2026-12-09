import { chartFrame, monitoringFrame, radiationFrame, retailFrame, budgetFrame, plannerFrame } from './illustration-frames.js';

// One lightweight clock for visible illustrations. SVG remains useful without JS.
export function initializeIllustrations(motion) {
  const scenes = [...document.querySelectorAll('[data-animated-art]')].map(svg => {
    const kind = svg.dataset.animatedArt;
    const find = selector => svg.querySelector(selector);
    if (kind === 'retail') {
      const bars=[...svg.querySelectorAll('.app-bar')];
      return {svg, draw(time) {
        retailFrame(time).forEach((height,index) => {
          bars[index].setAttribute('height',height.toFixed(2));
          bars[index].setAttribute('y',(254 - height).toFixed(2));
        });
      }};
    }
    if (kind === 'spendly') {
      const amount=find('.budget-amount'), progress=find('.app-progress');
      const format=new Intl.NumberFormat('id-ID');
      return {svg, draw(time) {
        const {remaining,limit}=budgetFrame(time);
        amount.textContent='Rp'+format.format(remaining);
        progress.setAttribute('width',(170 * remaining / limit).toFixed(2));
      }};
    }
    if (kind === 'planner') {
      const selection=find('.planner-selection'), check=find('.planner-check');
      return {svg, draw(time) {
        const {x,y,checkOpacity}=plannerFrame(time);
        selection.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`);
        check.setAttribute('opacity',checkOpacity.toFixed(3));
      }};
    }
    if (kind === 'data') {
      const line = find('.chart-line'), area = find('.chart-area');
      const dots = [...svg.querySelectorAll('.chart-dot')];
      const x = [50,130,210,290,370,450,550];
      return { svg, draw(time) {
        const y = chartFrame(time);
        const path = x.map((value,i) => `${i ? 'L' : 'M'}${value} ${y[i].toFixed(2)}`).join('');
        line.setAttribute('d',path); area.setAttribute('d',path+'V245H50Z');
        dots.forEach((dot,i) => dot.setAttribute('cy',y[i].toFixed(2)));
      }};
    }
    if (kind === 'iot') {
      const left=find('.curtain-left'), right=find('.curtain-right');
      return { svg, draw(time) {
        // Hold briefly at each end, then ease the pleated panels open or closed.
        const progress=Math.max(0,Math.min(1,(Math.sin(time * .8) + 1) * .7 - .2));
        const width=(.28 + .72 * (progress * progress * (3 - 2 * progress))).toFixed(4);
        left.setAttribute('transform',`translate(65 0) scale(${width} 1)`);
        right.setAttribute('transform',`translate(275 0) scale(${width} 1)`);
      }};
    }
    if (kind === 'antenna') {
      const contours=[...svg.querySelectorAll('.rf-lobe')];
      return { svg, draw(time) {
        const path=radiationFrame(time);
        contours.forEach(contour => contour.setAttribute('d',path));
      }};
    }
    if (kind === 'security') {
      const ring=find('.risk-ring'), score=find('.risk-total');
      const bars=[...svg.querySelectorAll('.risk-bar')], labels=[...svg.querySelectorAll('.risk-value')];
      return {svg, draw(time) {
        const {components,total}=monitoringFrame(time);
        score.textContent=String(total);
        ring.setAttribute('stroke-dasharray',`${total} ${100-total}`);
        components.forEach((value,index) => {
          bars[index].setAttribute('width',(143 * value / 100).toFixed(2));
          labels[index].textContent=String(value);
        });
      }};
    }
    if (kind === 'scoring') {
      const flow=find('.scoring-flow');
      return {svg, draw(time) {
        flow.setAttribute('stroke-dashoffset',(-time * 12 % 16).toFixed(2));
      }};
    }
    if (kind === 'lab') {
      const wave=find('.lab-wave');
      return { svg, draw(time) {
        const points=Array.from({length:109},(_,i) => {
          const x=i * 215 / 108;
          const y=79 - 32 * Math.sin(x * Math.PI * 2 / 70 + time * 2.2);
          return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
        });
        wave.setAttribute('d',points.join(''));
      }};
    }
    return null;
  }).filter(Boolean);
  if (!scenes.length) return;
  const active=new Set();
  const printing=matchMedia('print');
  let frame=0, lastTime=0;
  scenes.forEach(scene => { scene.time=0; });
  function tick(time) {
    frame=0;
    if (motion.paused || printing.matches || !active.size) return;
    if (!lastTime) lastTime=time;
    if (time-lastTime >= 32) {
      const elapsed=Math.min(time-lastTime,100)/1000; lastTime=time;
      active.forEach(scene => { scene.time+=elapsed; scene.draw(scene.time); });
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame=0; lastTime=0;
    if (!motion.paused && !printing.matches && active.size) frame=requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    const byElement=new Map(scenes.map(scene => [scene.svg,scene]));
    const observer=new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const scene=byElement.get(entry.target);
        if(entry.isIntersecting) active.add(scene); else active.delete(scene);
      });
      sync();
    });
    scenes.forEach(scene => observer.observe(scene.svg));
  } else scenes.forEach(scene => active.add(scene));
  motion.subscribe(sync);
  printing.addEventListener('change',sync);
  sync();
}
