// script.js - Blood pH & Osmoregulation Homeostasis Logic

document.addEventListener('DOMContentLoaded', () => {
  // --- Tab Switching Logic ---
  const tabSim = document.getElementById('tab-sim');
  const tabTheory = document.getElementById('tab-theory');
  const tabQuiz = document.getElementById('tab-quiz');

  const viewSim = document.getElementById('view-sim');
  const viewTheory = document.getElementById('view-theory');
  const viewQuiz = document.getElementById('view-quiz');

  function switchTab(activeTab, activeView) {
    [tabSim, tabTheory, tabQuiz].forEach(tab => tab.classList.remove('active'));
    [viewSim, viewTheory, viewQuiz].forEach(view => {
      view.classList.remove('active-view');
      view.classList.add('hidden-view');
    });

    activeTab.classList.add('active');
    activeView.classList.remove('hidden-view');
    activeView.classList.add('active-view');
  }

  tabSim.addEventListener('click', () => switchTab(tabSim, viewSim));
  tabTheory.addEventListener('click', () => switchTab(tabTheory, viewTheory));
  tabQuiz.addEventListener('click', () => {
    switchTab(tabQuiz, viewQuiz);
    resetQuizState();
  });


  // --- Simulation Configuration & State ---
  const appContainer = document.getElementById('app-container');
  const statusBadge = document.getElementById('status-badge');
  const statusMessage = document.getElementById('status-message');
  const phValueEl = document.getElementById('ph-value');
  const gaugeFill = document.getElementById('gauge-fill');
  
  const co2Slider = document.getElementById('co2-slider');
  const co2Display = document.getElementById('co2-display');
  
  const bloodVessel = document.getElementById('blood-vessel');
  const soluteText = document.getElementById('rbc-state-text');
  const soluteDesc = document.getElementById('rbc-state-desc');
  
  // Intake buttons
  const btnLemon = document.getElementById('btn-lemon');
  const btnSaltwater = document.getElementById('btn-saltwater');
  const btnWater = document.getElementById('btn-water');
  const btnAntacid = document.getElementById('btn-antacid');
  
  // Respiration buttons
  const btnHyper = document.getElementById('btn-hyper');
  const btnHypo = document.getElementById('btn-hypo');
  const btnReset = document.getElementById('btn-reset');

  // Equilibrium equation DOM elements
  const eqArrow1Fwd = document.getElementById('eq-arrow1-fwd');
  const eqArrow1Bwd = document.getElementById('eq-arrow1-bwd');
  const eqArrow2Fwd = document.getElementById('eq-arrow2-fwd');
  const eqArrow2Bwd = document.getElementById('eq-arrow2-bwd');
  const eqCo2 = document.getElementById('eq-co2');
  const eqH2co3 = document.getElementById('eq-h2co3');
  const eqHHco3 = document.getElementById('eq-h-hco3');
  const reactionLabel = document.getElementById('reaction-direction-label');

  // Human body organ elements
  const organBrain = document.getElementById('organ-brain');
  const organLeftLung = document.getElementById('organ-left-lung');
  const organRightLung = document.getElementById('organ-right-lung');
  const organHeart = document.getElementById('organ-heart');
  const organLeftKidney = document.getElementById('organ-left-kidney');
  const organRightKidney = document.getElementById('organ-right-kidney');
  const organBladder = document.getElementById('organ-bladder');
  const urethraStream = document.getElementById('urethra-stream');
  const breathAnchor = document.getElementById('breath-anchor');

  // Organ system symptom descriptions
  const brainDesc = document.getElementById('brain-desc');
  const lungDesc = document.getElementById('lung-desc');
  const kidneyDesc = document.getElementById('kidney-desc');
  
  // Physics engine arrays
  const rbcs = [];
  const particles = [];
  
  // Simulation State
  let state = {
    pCO2: 40,            // mmHg (normal: 35~45)
    hco3: 24,            // mEq/L (normal: 22~26)
    concentration: 0,    // 0 = Isotonic, >0 = Hypertonic (crenated), <0 = Hypotonic (swollen)
    urineExcreting: false,
    kidneyGlow: false
  };

  // SVG Red Blood Cell Constants
  function getRbcSVG(type, id) {
    if (type === 'shrunk') {
      return `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <radialGradient id="rbcGradShrunk-${id}" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#ff5555"/>
            <stop offset="50%" stop-color="#990000"/>
            <stop offset="100%" stop-color="#3a0002"/>
          </radialGradient>
        </defs>
        <path d="M 50,16 L 53,27 L 63,20 L 61,31 L 72,28 L 68,38 L 79,40 L 71,48 L 80,55 L 70,60 L 76,70 L 65,70 L 67,81 L 57,77 L 50,86 L 43,77 L 33,81 L 35,70 L 24,70 L 30,60 L 20,55 L 29,48 L 21,40 L 32,38 L 28,28 L 39,31 L 37,20 L 47,27 Z" 
              fill="url(#rbcGradShrunk-${id})" stroke="#220001" stroke-width="2" stroke-linejoin="round"/>
        <path d="M 44,45 Q 50,47 56,45 M 41,53 Q 50,51 59,53 M 48,39 L 48,43 M 52,57 L 52,61" stroke="#220001" stroke-width="1.5" fill="none" opacity="0.5"/>
      </svg>`;
    } else if (type === 'swollen') {
      return `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <radialGradient id="rbcGradSwollen-${id}" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#ffa6a6"/>
            <stop offset="55%" stop-color="#ff4d4d"/>
            <stop offset="85%" stop-color="#b80f14"/>
            <stop offset="100%" stop-color="#6e0002"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="47" fill="url(#rbcGradSwollen-${id})" stroke="#4a0002" stroke-width="1.5"/>
        <path d="M 22,22 A 40,40 0 0,1 78,22" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.3"/>
      </svg>`;
    } else {
      // Normal biconcave shape
      return `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <radialGradient id="rbcGradNormal-${id}" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#ff6b6b"/>
            <stop offset="45%" stop-color="#e63946"/>
            <stop offset="75%" stop-color="#9b2226"/>
            <stop offset="100%" stop-color="#4a0002"/>
          </radialGradient>
          <radialGradient id="rbcDepressNormal-${id}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#300000" stop-opacity="0.9"/>
            <stop offset="60%" stop-color="#9b2226" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#e63946" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="44" fill="url(#rbcGradNormal-${id})" stroke="#3a0002" stroke-width="2"/>
        <circle cx="50" cy="50" r="20" fill="url(#rbDepressNormal-${id})"/>
      </svg>`;
    }
  }

  // Calculate Blood pH using Henderson-Hasselbalch equation: pH = 6.1 + log10(HCO3- / (0.03 * pCO2))
  function calculateBloodPH() {
    const dissolvedCO2 = 0.03 * state.pCO2;
    if (dissolvedCO2 <= 0 || state.hco3 <= 0) return 7.40;
    return 6.1 + Math.log10(state.hco3 / dissolvedCO2);
  }

  // --- Initialize simulation elements ---
  function initSimulation() {
    // Spawn 10 RBCs in blood vessel
    for (let i = 0; i < 11; i++) {
      createRBC(i);
    }
    
    // Initial particle count spawn
    syncParticles();
    
    // Set up organ animations
    organHeart.classList.add('pulsing');
    
    updateSimulationUI();
    animateSimulationLoop();
  }

  // Create Red Blood Cell object
  function createRBC(id) {
    const rbcEl = document.createElement('div');
    rbcEl.className = 'rbc';
    rbcEl.id = `rbc-cell-${id}`;
    
    const x = Math.random() * (bloodVessel.clientWidth - 70);
    const y = Math.random() * (bloodVessel.clientHeight - 70);
    
    const vx = 0.4 + Math.random() * 0.8; // Drift rightwards
    const vy = (Math.random() - 0.5) * 0.4;
    
    rbcEl.style.left = `${x}px`;
    rbcEl.style.top = `${y}px`;
    rbcEl.innerHTML = getRbcSVG('normal', id);
    
    bloodVessel.appendChild(rbcEl);
    rbcs.push({
      el: rbcEl,
      id: id,
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      currentType: 'normal',
      waterInterval: null
    });
  }

  // Adjust RBC visual state based on solute concentration
  function updateRbcStates() {
    let targetType = 'normal';
    if (state.concentration >= 2.5) {
      targetType = 'shrunk';
    } else if (state.concentration <= -2.5) {
      targetType = 'swollen';
    }

    rbcs.forEach(r => {
      if (r.currentType !== targetType) {
        r.currentType = targetType;
        r.el.innerHTML = getRbcSVG(targetType, r.id);
        
        // Trigger water molecule emission direction arrow animations
        triggerWaterArrows(r, targetType);
      }
    });

    // Update solute explainer box text
    if (targetType === 'shrunk') {
      soluteText.textContent = '찌그러짐 (고장액)';
      soluteText.style.color = 'var(--color-primary)';
      soluteDesc.textContent = '혈장 농도가 높아 삼투압에 의해 적혈구 내의 수분이 밖으로 빠져나가 찌그러집니다.';
    } else if (targetType === 'swollen') {
      soluteText.textContent = '팽창/용혈 위험 (저장액)';
      soluteText.style.color = '#3b82f6';
      soluteDesc.textContent = '혈장 농도가 낮아 상대적으로 농도가 높은 적혈구 내부로 물이 들어가 팽창합니다. 심하면 터질 수 있습니다.';
    } else {
      soluteText.textContent = '정상 (등장액)';
      soluteText.style.color = 'var(--color-success)';
      soluteDesc.textContent = '적혈구 내액과 외액의 농도가 같아 수분의 알짜 이동이 없으며 정상 형태를 유지합니다.';
    }
  }

  // Spawns small H2O text arrows floating out or into RBCs
  function triggerWaterArrows(rbc, type) {
    if (rbc.waterInterval) clearInterval(rbc.waterInterval);
    if (type === 'normal') return;
    
    let count = 0;
    rbc.waterInterval = setInterval(() => {
      if (count++ > 6) {
        clearInterval(rbc.waterInterval);
        return;
      }
      
      const arrow = document.createElement('div');
      arrow.className = 'water-arrow';
      arrow.textContent = type === 'shrunk' ? 'H₂O ➔' : '➔ H₂O';
      arrow.style.color = '#60a5fa';
      
      let dx = 0;
      let dy = 0;
      
      if (type === 'shrunk') {
        // Leaving cell
        arrow.style.left = `${rbc.x + 20}px`;
        arrow.style.top = `${rbc.y + 20}px`;
        dx = (Math.random() - 0.5) * 50;
        dy = (Math.random() - 0.5) * 50;
        if (dx === 0 && dy === 0) dx = 30;
      } else {
        // Entering cell
        dx = (Math.random() - 0.5) * 40;
        dy = (Math.random() - 0.5) * 40;
        arrow.style.left = `${rbc.x + 20 - dx}px`;
        arrow.style.top = `${rbc.y + 20 - dy}px`;
      }
      
      arrow.style.setProperty('--dx', `${dx}px`);
      arrow.style.setProperty('--dy', `${dy}px`);
      
      bloodVessel.appendChild(arrow);
      setTimeout(() => arrow.remove(), 1500);
    }, 400);
  }

  // Adjust particles spawned visually to represent biochemical state
  function syncParticles() {
    // Remove old chemical particles
    const existing = bloodVessel.querySelectorAll('.molecule-particle');
    existing.forEach(e => e.remove());
    particles.length = 0;

    // Determine counts based on chemical status
    const hCount = Math.max(2, Math.round(state.hco3 > 0 ? (state.pCO2 * 0.12 / (state.hco3 * 0.05)) * 14 : 35));
    const hco3Count = Math.min(35, Math.max(4, Math.round(state.hco3 * 0.8)));
    const co2Count = Math.min(35, Math.max(3, Math.round(state.pCO2 * 0.5)));
    
    spawnMolecule('H⁺', hCount, '#ef4444');
    spawnMolecule('HCO₃⁻', hco3Count, '#60a5fa');
    spawnMolecule('CO₂', co2Count, '#94a3b8');
  }

  function spawnMolecule(text, count, color) {
    for (let i = 0; i < count; i++) {
      const pEl = document.createElement('div');
      pEl.className = 'molecule-particle';
      pEl.textContent = text;
      pEl.style.color = color;
      
      const x = Math.random() * (bloodVessel.clientWidth - 30);
      const y = Math.random() * (bloodVessel.clientHeight - 30);
      
      const vx = (Math.random() - 0.5) * 0.8;
      const vy = (Math.random() - 0.5) * 0.8;
      
      bloodVessel.appendChild(pEl);
      particles.push({
        el: pEl,
        x: x,
        y: y,
        vx: vx,
        vy: vy
      });
    }
  }

  // --- Real-time updates for UI ---
  function updateSimulationUI() {
    const ph = calculateBloodPH();
    const phFixed = ph.toFixed(2);
    
    // Update displays
    phValueEl.textContent = phFixed;
    co2Display.textContent = state.pCO2;
    co2Slider.value = state.pCO2;

    // Radial gauge rotation: normal pH = 7.4. Max scale represents 6.8 to 8.0 pH.
    // 0turn = 6.8, 0.25turn (90deg) = 7.4, 0.5turn (180deg) = 8.0
    let turn = 0.25 + ((ph - 7.4) / (8.0 - 6.8)) * 0.5;
    if (turn < 0) turn = 0;
    if (turn > 0.5) turn = 0.5;
    gaugeFill.style.transform = `rotate(${turn}turn)`;

    // Update severe states warning borders & badges
    appContainer.className = '';
    if (ph < 7.35) {
      statusBadge.textContent = '산증 (Acidosis)';
      statusBadge.className = 'status-badge danger';
      statusMessage.textContent = '혈액 pH 저하 감지! 인체의 호흡 및 비뇨계 항상성 보상 기전이 작동합니다.';
      appContainer.classList.add('warning-acidosis');
      gaugeFill.style.background = 'var(--color-primary)';
      phValueEl.style.color = 'var(--color-primary)';
    } else if (ph > 7.45) {
      statusBadge.textContent = '알칼리증 (Alkalosis)';
      statusBadge.className = 'status-badge danger';
      statusMessage.textContent = '혈액 pH 상승 감지! 이산화탄소를 축적하여 수소 이온 감소에 저항합니다.';
      appContainer.classList.add('warning-alkalosis');
      gaugeFill.style.background = 'var(--color-info)';
      phValueEl.style.color = 'var(--color-info)';
    } else {
      statusBadge.textContent = '정상';
      statusBadge.className = 'status-badge normal';
      statusMessage.textContent = '혈액 pH가 정상 범위(7.35 ~ 7.45)를 완벽하게 유지하고 있습니다.';
      gaugeFill.style.background = 'linear-gradient(to right, var(--color-primary), var(--color-success) 45%, var(--color-success) 55%, var(--color-info))';
      phValueEl.style.color = 'var(--color-success)';
    }

    // Le Chatelier arrow highlighting and equations
    highlightLeChatelier(ph);

    // Update RBC visuals
    updateRbcStates();

    // Trigger Homeostatic feedback controls (lungs, kidneys)
    triggerHomeostaticOrgans(ph);
  }

  function highlightLeChatelier(ph) {
    // Reset arrows
    eqArrow1Fwd.classList.remove('active');
    eqArrow1Bwd.classList.remove('active');
    eqArrow2Fwd.classList.remove('active');
    eqArrow2Bwd.classList.remove('active');
    
    eqCo2.style.color = 'var(--text-primary)';
    eqCo2.style.transform = 'scale(1)';
    eqH2co3.style.color = 'var(--text-primary)';
    eqH2co3.style.transform = 'scale(1)';
    eqHHco3.style.color = 'var(--text-primary)';
    eqHHco3.style.transform = 'scale(1)';

    if (ph < 7.38) {
      // Acidic: Shift left (Backward) to consume H+
      eqArrow1Bwd.classList.add('active');
      eqArrow2Bwd.classList.add('active');
      
      eqHHco3.style.color = 'var(--color-primary)';
      eqHHco3.style.transform = 'scale(1.08)';
      eqCo2.style.color = 'var(--color-info)';
      eqCo2.style.transform = 'scale(0.95)';
      
      reactionLabel.textContent = '역반응 우세 (H⁺ 증가로 인해 평형이 왼쪽으로 이동해 H⁺를 소비합니다)';
      reactionLabel.style.color = 'var(--color-info)';
    } else if (ph > 7.42) {
      // Basic: Shift right (Forward) to release H+
      eqArrow1Fwd.classList.add('active');
      eqArrow2Fwd.classList.add('active');
      
      eqCo2.style.color = 'var(--color-primary)';
      eqCo2.style.transform = 'scale(1.08)';
      eqHHco3.style.color = 'var(--color-info)';
      eqHHco3.style.transform = 'scale(0.95)';
      
      reactionLabel.textContent = '정반응 우세 (H⁺ 부족으로 인해 평형이 오른쪽으로 이동해 H⁺를 채웁니다)';
      reactionLabel.style.color = 'var(--color-primary)';
    } else {
      reactionLabel.textContent = '동적 평형 상태 (정반응 속도 = 역반응 속도)';
      reactionLabel.style.color = 'var(--text-muted)';
    }
  }

  // --- Homeostatic Feedback Organ controls ---
  let breathInterval = null;
  let kidneyInterval = null;

  function triggerHomeostaticOrgans(ph) {
    // 1. Lungs breathing animation and CO2 emission
    organLeftLung.className = 'body-organ lung left';
    organRightLung.className = 'body-organ lung right';
    
    if (ph < 7.35) {
      // Acidosis: breathe fast and deep
      organLeftLung.classList.add('breathe-fast');
      organRightLung.classList.add('breathe-fast');
      lungDesc.textContent = '보상 상태: 과호흡(Hyperventilation). 빠르고 깊은 호흡으로 날숨을 늘려 CO₂를 급속 방출합니다.';
      
      startBreathingSmoke(150); // fast smoke emission
    } else if (ph > 7.45) {
      // Alkalosis: breathe slow and shallow
      organLeftLung.classList.add('breathe-slow');
      organRightLung.classList.add('breathe-slow');
      lungDesc.textContent = '보상 상태: 저호흡(Hypoventilation). 호흡을 느리고 얕게 억제하여 체내에 CO₂를 보존합니다.';
      
      startBreathingSmoke(900); // slow smoke emission
    } else {
      // Isotonic normal breathing
      organLeftLung.classList.add('breathe-normal');
      organRightLung.classList.add('breathe-normal');
      lungDesc.textContent = '정상 호흡 상태: 분당 12-16회로 안정적인 기체 교환을 수행하고 있습니다.';
      
      startBreathingSmoke(400); // normal smoke
    }

    // 2. Kidneys filtration and urine excretion
    // Excrete acid via urine when pH is low
    if (ph < 7.35) {
      organLeftKidney.className = 'body-organ kidney left filtering';
      organRightKidney.className = 'body-organ kidney right filtering';
      organBladder.className = 'body-organ bladder filtering';
      urethraStream.style.display = 'block';
      kidneyDesc.innerHTML = '<span style="color:#ffd000; font-weight:bold;">보상 작동:</span> 콩팥 세뇨관에서 수소 이온(H⁺)을 소변으로 강제 유출시키고 탄산수소 이온(HCO₃⁻)을 적극 재흡수하여 혈액 pH를 올립니다.';
      
      startUrineDrip(true);
    } else {
      organLeftKidney.className = 'body-organ kidney left';
      organRightKidney.className = 'body-organ kidney right';
      organBladder.className = 'body-organ bladder';
      urethraStream.style.display = 'none';
      
      if (ph > 7.45) {
        kidneyDesc.textContent = '보상 작동: 세뇨관 H⁺ 배출을 억제하고 소변을 통해 알칼리성 HCO₃⁻ 배출을 소폭 증대시킵니다.';
      } else {
        kidneyDesc.textContent = '정상 작동: 수소 이온과 수분을 적절히 여과해 신체의 전해질 항상성을 평온히 조절합니다.';
      }
      
      startUrineDrip(false);
    }

    // 3. Brain status symptoms
    if (ph < 7.35) {
      brainDesc.innerHTML = '<span style="color:var(--color-primary); font-weight:bold;">산성 증상:</span> 혈중 산 농도가 높아 뇌 신경 전도가 둔화됩니다. 두통, 나른함, 의식 혼탁, 졸음이 발생합니다.';
      organBrain.style.fill = '#ef4444';
      organBrain.style.stroke = '#ef4444';
    } else if (ph > 7.45) {
      brainDesc.innerHTML = '<span style="color:var(--color-info); font-weight:bold;">알칼리성 증상:</span> 신경계 흥분도가 과도해집니다. 어지러움, 손발 끝 저림, 얼굴 실룩거림, 경련이 유발될 수 있습니다.';
      organBrain.style.fill = '#3b82f6';
      organBrain.style.stroke = '#3b82f6';
    } else {
      brainDesc.textContent = '정상: 대뇌의 혈류 및 산소 포화도가 정상적이며 의식 상태가 명료합니다.';
      organBrain.style.fill = '#f59e0b';
      organBrain.style.stroke = '#f59e0b';
    }
  }

  // Visualizing gas bubbles rising from mouth
  // (Left lung coordinate: 100, 107. Right lung: 140, 107. Trachea top: 120, 80)
  function startBreathingSmoke(intervalMs) {
    if (breathInterval) clearInterval(breathInterval);
    breathInterval = setInterval(() => {
      const bubble = document.createElement('div');
      bubble.className = 'co2-gas-bubble';
      bubble.textContent = 'CO₂';
      
      // Random direction outward
      const cx = -30 - Math.random() * 50;
      const cy = -40 - Math.random() * 40;
      
      bubble.style.setProperty('--cx', `${cx}px`);
      bubble.style.setProperty('--cy', `${cy}px`);
      
      breathAnchor.appendChild(bubble);
      setTimeout(() => bubble.remove(), 1800);
    }, intervalMs);
  }

  // Visualizing urine particles flowing down ureters
  function startUrineDrip(active) {
    if (kidneyInterval) clearInterval(kidneyInterval);
    if (!active) return;

    kidneyInterval = setInterval(() => {
      // Spawn particles at kidneys
      const side = Math.random() > 0.5 ? 'left' : 'right';
      const particle = document.createElement('div');
      particle.className = 'urine-particle';
      
      const humanBodyWrapper = document.querySelector('.human-body-wrapper');
      
      // Ureter coordinates inside SVG:
      // Left kidney center: around x=96, y=230. Bladder: x=120, y=288
      // Right kidney center: around x=144, y=230.
      let sx = side === 'left' ? 40 : 60; // relative px offset on the element wrapper
      let sy = 143;
      
      particle.style.left = `${sx}px`;
      particle.style.top = `${sy}px`;
      humanBodyWrapper.appendChild(particle);
      
      // Animate down to bladder
      let steps = 0;
      const animateUrine = setInterval(() => {
        steps++;
        let bladderX = 50; // center
        let bladderY = 180;
        
        let cx = sx + (bladderX - sx) * (steps / 20);
        let cy = sy + (bladderY - sy) * (steps / 20);
        
        particle.style.left = `${cx}px`;
        particle.style.top = `${cy}px`;
        
        if (steps >= 20) {
          clearInterval(animateUrine);
          
          // drip down bladder and urethra
          const dripDown = setInterval(() => {
            bladderY += 3;
            particle.style.top = `${bladderY}px`;
            if (bladderY > 215) {
              clearInterval(dripDown);
              particle.remove();
            }
          }, 40);
        }
      }, 30);
      
    }, 450);
  }

  // --- Particle Movement & RBC Physics Drift loop ---
  function animateSimulationLoop() {
    // 1. Move RBCs (Flow rightwards)
    rbcs.forEach(r => {
      r.x += r.vx;
      r.y += r.vy;

      // Wrap around screen boundaries
      if (r.x > bloodVessel.clientWidth + 20) {
        r.x = -60;
        r.y = Math.random() * (bloodVessel.clientHeight - 60);
      }
      if (r.y < -30) r.y = bloodVessel.clientHeight;
      if (r.y > bloodVessel.clientHeight) r.y = -30;

      r.el.style.left = `${r.x}px`;
      r.el.style.top = `${r.y}px`;
      
      // Scale based on status
      const scale = r.currentType === 'shrunk' ? 0.75 : r.currentType === 'swollen' ? 1.18 : 1.0;
      r.el.style.transform = `scale(${scale})`;
    });

    // 2. Move molecules (Brownian random drift)
    particles.forEach(p => {
      p.x += p.vx + (Math.random() - 0.5) * 0.4;
      p.y += p.vy + (Math.random() - 0.5) * 0.4;

      // Bounding box collision bounce
      if (p.x <= 5 || p.x >= bloodVessel.clientWidth - 15) p.vx *= -1;
      if (p.y <= 5 || p.y >= bloodVessel.clientHeight - 15) p.vy *= -1;

      p.el.style.left = `${p.x}px`;
      p.el.style.top = `${p.y}px`;
    });

    requestAnimationFrame(animateSimulationLoop);
  }

  // --- Ingestion Event Actions ---
  function handleIntake(type, emoji) {
    // Spawn floating emoji
    const feedback = document.createElement('div');
    feedback.className = 'floating-food-feedback';
    feedback.textContent = emoji;
    feedback.style.left = `${bloodVessel.clientWidth / 2 - 20}px`;
    feedback.style.top = `-20px`;
    bloodVessel.appendChild(feedback);
    setTimeout(() => feedback.remove(), 1000);

    if (type === 'acid') {
      // Lemon: acid (decreases HCO3-) and solute (increases concentration)
      state.hco3 = Math.max(12, state.hco3 - 6);
      state.concentration = Math.min(4, state.concentration + 3);
      
      syncParticles();
      updateSimulationUI();

      // Buffer reaction + renal/respiratory recovery over time
      setTimeout(() => {
        // Respiratory compensation starts: hyperventilation drops CO2
        state.pCO2 = Math.max(30, state.pCO2 - 5);
        state.hco3 = Math.min(24, state.hco3 + 2); // Kidney reabsorption starts
        syncParticles();
        updateSimulationUI();
      }, 2000);

      // Kidney excretion clears acid, hydration restores solute concentration
      setTimeout(() => {
        state.pCO2 = Math.min(40, state.pCO2 + 2);
        state.hco3 = Math.min(24, state.hco3 + 4);
        state.concentration = Math.max(0, state.concentration - 2.5);
        syncParticles();
        updateSimulationUI();
      }, 6000);

    } else if (type === 'salt') {
      // Saltwater: neutral pH, but high solute concentration (hypertonic)
      state.concentration = Math.min(4, state.concentration + 3);
      updateSimulationUI();
      
      // Hydration system restores blood concentration slowly
      setTimeout(() => {
        state.concentration = Math.max(0, state.concentration - 3);
        updateSimulationUI();
      }, 6500);

    } else if (type === 'water') {
      // Water: neutral pH, dilutes blood concentration (hypotonic)
      state.concentration = Math.max(-4, state.concentration - 3);
      updateSimulationUI();

      // Urination/kidney water excretion restores concentration slowly
      setTimeout(() => {
        state.concentration = Math.min(0, state.concentration + 3);
        updateSimulationUI();
      }, 6500);

    } else if (type === 'antacid') {
      // Antacid: alkaline (increases HCO3-) and solute (increases concentration)
      state.hco3 = Math.min(32, state.hco3 + 6);
      state.concentration = Math.min(3, state.concentration + 2);
      
      syncParticles();
      updateSimulationUI();

      // Buffer system recovery: lungs retain CO2 (slow breathing)
      setTimeout(() => {
        state.pCO2 = Math.min(50, state.pCO2 + 5);
        syncParticles();
        updateSimulationUI();
      }, 2200);

      // Excreting base, restoring normalcy
      setTimeout(() => {
        state.pCO2 = Math.max(40, state.pCO2 - 5);
        state.hco3 = Math.max(24, state.hco3 - 6);
        state.concentration = Math.max(0, state.concentration - 2);
        syncParticles();
        updateSimulationUI();
      }, 6500);
    }
  }

  btnLemon.addEventListener('click', () => handleIntake('acid', '🍋'));
  btnSaltwater.addEventListener('click', () => handleIntake('salt', '🧂'));
  btnWater.addEventListener('click', () => handleIntake('water', '💧'));
  btnAntacid.addEventListener('click', () => handleIntake('antacid', '💊'));

  // --- Respiratory Controls ---
  co2Slider.addEventListener('input', (e) => {
    state.pCO2 = parseInt(e.target.value, 10);
    syncParticles();
    updateSimulationUI();
  });

  btnHyper.addEventListener('click', () => {
    state.pCO2 = 25;
    syncParticles();
    updateSimulationUI();
  });

  btnHypo.addEventListener('click', () => {
    state.pCO2 = 55;
    syncParticles();
    updateSimulationUI();
  });

  btnReset.addEventListener('click', () => {
    state.pCO2 = 40;
    state.hco3 = 24;
    state.concentration = 0;
    syncParticles();
    updateSimulationUI();
  });


  // --- Quiz Engine Logic ---
  const quizData = [
    {
      question: "1. 혈중 이산화탄소(CO₂) 분압이 호흡 억제 등으로 인해 높아질 때, 수소 이온(H⁺) 농도와 혈액의 pH는 완충 작용에 의해 각각 어떻게 변할까요?",
      options: [
        "H⁺ 농도가 증가하고, pH는 감소(산성화)한다.",
        "H⁺ 농도가 감소하고, pH는 증가(염기성화)한다.",
        "H⁺ 농도가 증가하고, pH도 증가한다.",
        "H⁺ 농도와 pH 모두 변하지 않고 원활하게 결합을 유지한다."
      ],
      answer: 0,
      explanation: "CO₂ 분압이 높아지면 탄산 완충계 평형식(CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻)에 의해 정반응(오른쪽)이 우세해집니다. 따라서 수소 이온(H⁺) 농도가 증가하게 되고, pH 지수는 반비례하여 감소(산성화)하게 됩니다."
    },
    {
      question: "2. 신체에 젖산(산성 용질)이 대량 분비되었을 때, 혈장 삼투압이 높아지는 원인과 이때 발생하는 적혈구의 대표적인 물리적 형태 변화는 무엇일까요?",
      options: [
        "혈장의 농도가 낮아져 물이 유입됨에 따라 적혈구가 부풀어 팽창한다.",
        "혈장의 농도가 높아져 적혈구의 수분이 밖으로 유출되며 성게처럼 찌그러진다(Crenation).",
        "삼투 현상과 무관하게 산성 이온 자체가 세포막을 녹여 용혈된다.",
        "산성과 무관하게 전해질의 결합으로 세포 팽창이 방지된다."
      ],
      answer: 1,
      explanation: "식사 혹은 물질 유입으로 혈중 용질 농도가 급증(고삼투압)하면, 물이 농도가 낮은 적혈구 내부에서 농도가 높은 혈장으로 유출되는 삼투압 원리가 적용됩니다. 이에 따라 수분이 빠져나간 적혈구는 찌그러지게 됩니다."
    },
    {
      question: "3. 혈중 pH 수치가 7.35 미만으로 떨어지는 '산증(Acidosis)' 상태가 감지되었을 때, 신체 연수에 의해 일어나는 폐(호흡계)의 생리학적 항상성 보상 기전은 무엇인가요?",
      options: [
        "호흡 속도와 깊이를 줄여 산소 공급을 최대한 제한한다.",
        "호흡을 멈춰 혈중 수소 이온의 누적을 촉진한다.",
        "호흡 속도와 깊이를 늘려(과호흡 유도) CO₂를 체외로 빠르게 방출시킨다.",
        "수분을 소변으로 방출시키기 위해 폐포막을 수축시킨다."
      ],
      answer: 2,
      explanation: "체내 pH 저하(산성) 시 우리 몸은 호흡 중추의 조절을 통해 폐의 호흡 속도와 깊이를 급속히 증가시킵니다. 과호흡으로 이산화탄소(CO₂)를 강제 배출시켜 혈중 [CO₂]를 떨어뜨리면, 완충 평형이 역반응(왼쪽)으로 우세하게 흘러 H⁺를 대량 소모해 pH를 복구시킵니다."
    },
    {
      question: "4. 산증이 발생했을 때 신장(비뇨기계)이 수행하는 가장 근본적인 화학적 항상성 유지 원리는 무엇일까요?",
      options: [
        "소변으로 탄산수소 이온(HCO₃⁻)을 대량으로 배출시킨다.",
        "소변을 통해 과잉 수소 이온(H⁺)을 유출시키고, 탄산수소 이온(HCO₃⁻) 재흡수를 촉진한다.",
        "사구체 여과 속도를 낮춰 수분의 재흡수를 완전히 억제한다.",
        "체온 유지를 위해 세뇨관 여과작용을 정상 상태보다 배가시킨다."
      ],
      answer: 1,
      explanation: "산성 수치가 완충 역량을 초과하여 장기화되면, 신장의 세뇨관은 소변으로 과량의 H⁺ 이온을 능동 분비하여 몸 밖으로 유출시킵니다. 동시에 보존해야 할 완충제인 HCO₃⁻의 재흡수를 촉진하여 혈중 알칼리도를 회복시킵니다."
    },
    {
      question: "5. 신체의 정상적인 대사 활동 및 혈액 삼투압 보존을 위해 유지해야 하는 건강한 혈액 pH 범위는 어디인가요?",
      options: [
        "pH 5.50 ~ 6.50 (약산성)",
        "pH 7.00 (중성)",
        "pH 7.35 ~ 7.45 (약염기성)",
        "pH 8.50 ~ 9.50 (염기성)"
      ],
      answer: 2,
      explanation: "인체 혈액은 약염기성인 pH 7.35 ~ 7.45의 좁은 스펙트럼에서 각종 체내 효소 활성과 산소 운반이 가장 정상적으로 이루어집니다."
    }
  ];

  let currentQuestionIndex = 0;
  let selectedOptionIndex = null;
  let score = 0;

  const quizIntro = document.getElementById('quiz-intro');
  const quizQuestionContainer = document.getElementById('quiz-question-container');
  const quizFeedbackContainer = document.getElementById('quiz-feedback-container');
  const quizResultContainer = document.getElementById('quiz-result-container');

  const btnStartQuiz = document.getElementById('btn-start-quiz');
  const quizProgress = document.getElementById('quiz-progress');
  const quizQuestionText = document.getElementById('quiz-question-text');
  const quizOptionsContainer = document.getElementById('quiz-options-container');
  const btnSubmitAnswer = document.getElementById('btn-submit-answer');

  const quizFeedbackBadge = document.getElementById('quiz-feedback-badge');
  const quizFeedbackExplanation = document.getElementById('quiz-feedback-explanation');
  const btnNextQuestion = document.getElementById('btn-next-question');

  const quizResultScore = document.getElementById('quiz-result-score');
  const quizResultComment = document.getElementById('quiz-result-comment');
  const btnRestartQuiz = document.getElementById('btn-restart-quiz');

  function resetQuizState() {
    currentQuestionIndex = 0;
    selectedOptionIndex = null;
    score = 0;
    
    quizIntro.classList.remove('hidden-view');
    quizQuestionContainer.classList.add('hidden-view');
    quizFeedbackContainer.classList.add('hidden-view');
    quizResultContainer.classList.add('hidden-view');
  }

  function startQuiz() {
    quizIntro.classList.add('hidden-view');
    quizQuestionContainer.classList.remove('hidden-view');
    loadQuestion();
  }

  function loadQuestion() {
    selectedOptionIndex = null;
    btnSubmitAnswer.disabled = true;
    quizFeedbackContainer.classList.add('hidden-view');
    
    const currentQ = quizData[currentQuestionIndex];
    quizProgress.textContent = `문제 ${currentQuestionIndex + 1} / ${quizData.length}`;
    quizQuestionText.textContent = currentQ.question;
    
    quizOptionsContainer.innerHTML = '';
    currentQ.options.forEach((optionText, index) => {
      const optionBtn = document.createElement('button');
      optionBtn.className = 'quiz-option';
      optionBtn.textContent = optionText;
      optionBtn.addEventListener('click', () => selectOption(index));
      quizOptionsContainer.appendChild(optionBtn);
    });
  }

  function selectOption(index) {
    selectedOptionIndex = index;
    btnSubmitAnswer.disabled = false;
    
    const options = quizOptionsContainer.querySelectorAll('.quiz-option');
    options.forEach((opt, idx) => {
      if (idx === index) {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });
  }

  function submitAnswer() {
    const currentQ = quizData[currentQuestionIndex];
    const isCorrect = selectedOptionIndex === currentQ.answer;
    
    if (isCorrect) {
      score++;
      quizFeedbackBadge.textContent = '정답입니다! 🎉';
      quizFeedbackBadge.className = 'feedback-badge correct';
    } else {
      quizFeedbackBadge.textContent = '오답입니다. 😢';
      quizFeedbackBadge.className = 'feedback-badge incorrect';
    }
    
    quizFeedbackExplanation.textContent = currentQ.explanation;
    quizFeedbackContainer.classList.remove('hidden-view');
    btnSubmitAnswer.disabled = true;
  }

  function nextQuestion() {
    currentQuestionIndex++;
    if (currentQuestionIndex < quizData.length) {
      loadQuestion();
    } else {
      showResults();
    }
  }

  function showResults() {
    quizQuestionContainer.classList.add('hidden-view');
    quizFeedbackContainer.classList.add('hidden-view');
    quizResultContainer.classList.remove('hidden-view');
    
    quizResultScore.textContent = `${score} / ${quizData.length} 문제 정답`;
    
    if (score === quizData.length) {
      quizResultComment.textContent = '대단하네요! 삼투 원리와 산-염기 화학 완충 작용 및 인체 보상 조절 메커니즘을 완벽히 정복하셨습니다!';
    } else if (score >= 3) {
      quizResultComment.textContent = '준수한 성적입니다! 헷갈렸던 문항의 해설을 천천히 복습하면서 지식을 완성해 보세요.';
    } else {
      quizResultComment.textContent = '개념 학습 탭에서 르샤틀리에 원리와 신장/호흡 항상성 파트를 좀 더 정독한 뒤 재도전해 보세요!';
    }
  }

  btnStartQuiz.addEventListener('click', startQuiz);
  btnSubmitAnswer.addEventListener('click', submitAnswer);
  btnNextQuestion.addEventListener('click', nextQuestion);
  btnRestartQuiz.addEventListener('click', resetQuizState);

  // Initialize
  initSimulation();
});
