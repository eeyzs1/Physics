'use strict';
// One drawing and one calculation per model for both offline editions.
// Only authored strings and numbers are passed to the SVG helpers.
(() => {
  const say = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  const green = '#146a60', orange = '#ad5b1e', grid = '#819b93';
  const line = (x1, y1, x2, y2, color = green, width = 3) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"/>`;
  const label = (x, y, text, anchor = 'start') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
  const dot = (x, y, r = 6, fill = orange) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const trace = (points, color = green) =>
    `<polyline points="${points.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="3"/>`;
  const axes = (x, y, baseline = 190) =>
    line(50, baseline, 570, baseline, grid, 2) + line(50, 190, 50, 36, grid, 2) +
    label(310, 220, x, 'middle') + label(50, 26, y);
  // f takes a horizontal fraction from 0 to 1 and returns a fraction of the plot height.
  const curve = (f, steps = 100, color = green) => trace(
    Array.from({length: steps + 1}, (_, i) => [50 + 520*i/steps, 190 - 150*f(i/steps)]), color);
  const point = (x, y) => dot(50 + 520*x, 190 - 150*y);
  const labs = {
    units: {
      intro: say('从 x = 2 m 出发，经过 4 s。把终点移到起点左侧，平均速度的符号会怎样变？',
                 'Start at x = 2 m and travel for 4 s. What sign will the average velocity have if the end lies to the left of the start?'),
      limit: say('向右为正。图中只标出起点和终点，无法据此判定中途是否折返。',
                 'Right is positive. The endpoints alone cannot tell you whether the motion reversed along the way.'),
      draw(dx) {
        const end = 320 + 23*dx;
        const svg = line(45, 125, 595, 125, grid, 2) + line(320, 125, end, 125) +
          dot(320, 125, 9, green) + dot(end, 125) +
          label(320, 168, 'x₀ = 2 m', 'middle') + label(end, 92, `x = ${(2+dx).toFixed(1)} m`, 'middle');
        return [svg, `Δx = ${dx.toFixed(1)} m   ·   Δt = 4 s   ·   ${say('平均速度', 'Average velocity')} = ${(dx/4).toFixed(3)} m/s`];
      }
    },
    motion: {
      intro: say('质量为 2 kg 的物体从静止开始运动。合力加倍时，4 s 内的位移怎样变化？',
                 'A mass of 2 kg starts from rest. What happens to its displacement in 4 s if the net force doubles?'),
      limit: say('沿直线受恒定合力。图中横轴是时间，曲线描述位移随时间的变化。',
                 'The net force is constant along a line. The horizontal axis shows time, so the curve describes displacement over time.'),
      draw(force) {
        return [axes('t (0–4 s)', 'Δx (0–40 m)') + curve(u => force*u*u/10),
          `F = ${force.toFixed(1)} N   ·   a = F/m = ${(force/2).toFixed(2)} m/s²   ·   Δx(4 s) = ${(4*force).toFixed(1)} m`];
      }
    },
    wave: {
      intro: say('波速固定为 2 m/s。先预测频率加倍时，橙线标出的相邻波峰间距怎样变化。',
                 'Wave speed is fixed at 2 m/s. If the frequency doubles, what happens to the orange span between adjacent crests?'),
      limit: say('这是同一时刻的空间快照。横轴是位置，纵轴是质点相对平衡位置的位移。拖动滑块改变频率，时间保持不变。',
                 'This snapshot plots displacement from equilibrium against position. Changing the frequency leaves the time of the snapshot fixed.'),
      draw(f) {
        const wavelength = 2/f;
        const span = 520*wavelength/4, left = 50 + span/4, right = left + span;
        const svg = axes('x (0–4 m)', say('相对位移','Relative displacement'), 115) +
          curve(u => 0.5 + 0.32*Math.sin(2*Math.PI*4*u/wavelength), 800) +
          line(left, 46, right, 46, orange) + line(left, 40, left, 65, orange) + line(right, 40, right, 65, orange);
        return [svg, `f = ${f.toFixed(1)} Hz   ·   λ = ${wavelength.toFixed(2)} m   ·   ${say('4 m 内的波长数', 'Wavelengths in 4 m')} = ${(4/wavelength).toFixed(1)}`];
      }
    },
    gas: {
      intro: say('密闭刚性容器中有一定量的理想气体。先将温度设为 300 K，再调到 600 K。压强和分子方均根速率会一起加倍吗？',
                 'An ideal gas is sealed in a rigid tank. Change the temperature from 300 K to 600 K. Do pressure and molecular rms speed both double?'),
      limit: say('相对于 300 K 作比较。线段从圆点出发，长度表示速率尺度，方向各异。示意图没有模拟单个分子的碰撞。',
                 'Compare with 300 K. Each segment starts at a dot. Length illustrates speed and the directions vary. Individual collisions are omitted.'),
      draw(T) {
        const ratio = T/300, speed = Math.sqrt(ratio);
        let svg = '<rect x="50" y="22" width="540" height="186" rx="6" fill="none" stroke="#819b93" stroke-width="2"/>';
        // Opposite pairs illustrate thermal motion without introducing a bulk drift.
        for (let i = 0; i < 20; i++) {
          const x = 110 + (i%5)*105, y = 49 + Math.floor(i/5)*44;
          const angle = (i%10)*2.4 + (i>=10 ? Math.PI : 0);
          const length = (8 + i%5)*speed;
          svg += line(x, y, x + length*Math.cos(angle), y + length*Math.sin(angle), orange) + dot(x, y, 5, green);
        }
        return [svg, `T = ${T} K   ·   p/p₃₀₀ = ${ratio.toFixed(3)}   ·   v_rms/v_rms(300 K) = ${speed.toFixed(3)}`];
      }
    },
    field: {
      intro: say('均匀电场 E = 100 N/C，向右为正。把电荷从正值调到负值，电场方向和受力方向各会怎样变化？',
                 'In a uniform field E = 100 N/C, right is positive. Reverse the sign of the charge. Which direction changes, the field or the force?'),
      limit: say('忽略试探电荷对电场的影响。橙色箭头表示电场力，q = 0 时电场力为零。',
                 'The test charge leaves the field unchanged. The orange arrow shows the electric force, which vanishes at q = 0.'),
      draw(q) {
        let svg = '';
        for (const y of [50, 183]) svg += line(60, y, 550, y, grid, 2) + label(555, y + 6, 'E →');
        svg += dot(320, 115, 18, '#bdd8d0') + label(320, 122, q === 0 ? '0' : q > 0 ? '+' : '−', 'middle');
        if (q !== 0) {
          const sign = Math.sign(q), x = 320 + 20*sign, tip = x + 21*q;
          const tail = tip - sign*Math.min(12, Math.abs(21*q));
          svg += line(x, 115, tip, 115, orange, 4) + line(tail, 108, tip, 115, orange) +
            line(tail, 122, tip, 115, orange) + label(tip, 94, 'F', 'middle');
        }
        return [svg, `q = ${q.toFixed(1)} μC   ·   F = qE = ${(q*100).toFixed(0)} μN`];
      }
    },
    refraction: {
      intro: say('光从空气射入玻璃。把入射角从 30° 降到 0°，再看光线是否改变传播方向。',
                 'Light enters glass from air. Reduce the angle of incidence from 30° to 0°. Does the ray still change direction?'),
      limit: say('角度从虚线所示的法线量起。上方为空气，下方为玻璃。只画入射和折射光线。',
                 'Measure both angles from the dashed normal. Air is above the interface and glass below. The reflected ray is omitted.'),
      draw(deg) {
        const a = deg*Math.PI/180, b = Math.asin(Math.sin(a)/1.5);
        const svg = line(40,115,600,115,grid,2) + '<path d="M320 10V220" stroke="#819b93" stroke-dasharray="5 5"/>' +
          line(320-95*Math.sin(a),115-95*Math.cos(a),320,115) +
          line(320,115,320+95*Math.sin(b),115+95*Math.cos(b),orange) +
          label(45,44, say('空气','Air') + '   n₁ = 1') + label(45,200, say('玻璃','Glass') + '   n₂ = 1.5') +
          label(340,32, say('法线','Normal'));
        return [svg, `θ₁ = ${deg}°   ·   θ₂ = ${(b*180/Math.PI).toFixed(2)}°   ·   ` +
          (deg === 0 ? say('正入射时方向不变。','Normal incidence leaves the direction unchanged.') :
                       say('折射光线偏向法线。','The refracted ray bends toward the normal.'))];
      }
    },
    relativity: {
      intro: say('运动时钟经过 1 s 的固有时间。比较 β = 0、0.60 和 0.99 时实验室测得的时间间隔。',
                 'The moving clock measures 1 s of proper time. Compare laboratory intervals for β = 0, 0.60 and 0.99.'),
      limit: say('仅比较匀速惯性系中的时间间隔，忽略引力和信号传播延迟。',
                 'This compares inertial frames in uniform relative motion. Gravity and signal travel times are excluded.'),
      draw(beta) {
        const gamma = b => 1/Math.sqrt(1 - b*b);
        const height = b => (gamma(b)-1)/7;
        return [axes('β = v/c (0–0.99)', 'γ (1–8)') + curve(u => height(0.99*u), 495) + point(beta/0.99, height(beta)),
          `β = ${beta.toFixed(2)}   ·   γ = ${gamma(beta).toFixed(3)}   ·   Δt = γΔτ = ${gamma(beta).toFixed(3)} s`];
      }
    },
    quantum: {
      intro: say('固定阱宽 L。先数出 n = 2 时阱内的节点，再预测 n = 3 时节点的位置。橙点只标内部节点。',
                 'Keep the width L fixed. Count the interior nodes at n = 2, then predict their positions for n = 3. Orange dots mark interior nodes.'),
      limit: say('横轴为 x/L，纵轴为无量纲概率密度 L|ψ|²。曲线下的面积给出相应区间内找到粒子的概率。',
                 'The axes are x/L and the dimensionless density L|ψ|². The area over an interval gives the probability of finding the particle there.'),
      draw(n) {
        let svg = axes('x/L (0–1)', 'L|ψ|² (0–2)') + curve(u => Math.sin(n*Math.PI*u)**2, 60*n);
        for (let j = 1; j < n; j++) svg += point(j/n, 0);
        return [svg, `n = ${n}   ·   Eₙ/E₁ = ${n*n}   ·   ${say('内部节点数','Interior nodes')} = ${n-1}`];
      }
    },
    spectrum: {
      intro: say('调节两能级的能量差，比较吸收或发射的光子在真空中的波长。',
                 'Vary the energy difference between two levels. Compare the vacuum wavelengths of the absorbed or emitted photons.'),
      limit: say('用 hc ≈ 1240 eV·nm。这个两能级模型略去选择定则、线宽和跃迁概率。',
                 'Use hc ≈ 1240 eV·nm. The two-level model omits selection rules, linewidths and transition probabilities.'),
      draw(gap) {
        const y = 180 - gap*14;
        const svg = line(140, 180, 500, 180) + line(140, y, 500, y) + line(320, 180, 320, y, orange, 4) +
          label(125, 195, 'E₁', 'end') + label(125, y, 'E₂', 'end') +
          line(514, y, 530, y, orange, 2) + line(514, 180, 530, 180, orange, 2) +
          line(522, y, 522, 180, orange, 2) + label(539, (y+180)/2+6, 'ΔE');
        return [svg, `ΔE = ${gap.toFixed(1)} eV   ·   λ ≈ ${(1240/gap).toFixed(1)} nm`];
      }
    },
    phase: {
      intro: say('从低温向右移动。到达虚线标出的临界温度时，自发磁化强度有多大？',
                 'Start at low temperature and move right. How much spontaneous magnetization remains at the dashed critical line?'),
      limit: say('无外场的单畴平均场示例，M/M₀ = √max(0, 1−T/Tc)。曲线只展示一个模型的临界行为。',
                 'Single domain in zero applied field. The mean-field curve M/M₀ = √max(0, 1−T/Tc) illustrates one model of critical behavior.'),
      draw(ratio) {
        const m = t => Math.sqrt(Math.max(0, 1-t));
        const svg = axes('T/Tc (0–2)', 'M/M₀ (0–1)') + '<path d="M310 36V190" stroke="#819b93" stroke-dasharray="6 4"/>' +
          label(325, 55, 'T = Tc') + curve(u => m(2*u), 200) + point(ratio/2, m(ratio));
        return [svg, `T/Tc = ${ratio.toFixed(2)}   ·   M/M₀ = ${m(ratio).toFixed(3)}`];
      }
    },
    decay: {
      intro: say('从 1000 个未衰变的核开始。每过一个半衰期，期望剩余数和上一次相比有什么变化？',
                 'Start with 1000 undecayed nuclei. Compare the expected number remaining after each successive half-life.'),
      limit: say('假设每个核独立衰变且衰变率恒定。期望值可以是小数，一次实验的实际核数只能是整数。',
                 'Nuclei decay independently at a constant rate per surviving nucleus. An expectation may be fractional, while an observed count is an integer.'),
      draw(halfLives) {
        const fraction = 2**(-halfLives);
        return [axes('t/T (0–10)', 'N/N₀ (0–1)') + curve(u => 2**(-10*u)) + point(halfLives/10, fraction),
          `t/T = ${halfLives.toFixed(1)}   ·   N/N₀ = ${(100*fraction).toFixed(3)}%   ·   ${say('期望剩余核数','Expected survivors')} ≈ ${(1000*fraction).toFixed(3)}`];
      }
    },
    collision: {
      intro: say('产生 200 个目标事件。将探测效率调到 0.11，先估计会记录几个，再核对图中深色面积。',
                 'Start with 200 signal events. Predict how many will be recorded at efficiency 0.11, then check the dark area.'),
      limit: say('每个整格代表 10 个事件，部分填色按面积折算。深色表示预计记录的部分，浅色表示漏掉的部分。图中忽略本底和随机涨落。',
                 'Each full square represents 10 events. A partial fill counts in proportion to its area. Dark shows expected detections and pale shows misses. Backgrounds and random fluctuations are omitted.'),
      draw(efficiency) {
        // The slider moves in 1% steps, so each step represents exactly two expected events.
        const detected = Math.round(200*efficiency);
        let svg = '';
        for (let i = 0; i < 20; i++) {
          const x = 53 + (i%10)*55, y = 45 + Math.floor(i/10)*60;
          const count = Math.max(0, Math.min(10, detected - i*10));
          svg += `<rect x="${x}" y="${y}" width="40" height="40" fill="#cad7cc"/>`;
          if (count) svg += `<rect class="detected" x="${x}" y="${y}" width="${4*count}" height="40" fill="${green}"/>`;
        }
        svg += label(320, 200, say('每格 10 个事件','10 events per square'), 'middle');
        return [svg, `ε = ${efficiency.toFixed(2)}   ·   ${say('预期记录','Expected detections')} = ${detected} / 200   ·   ${say('预期漏掉','Expected misses')} = ${200-detected}`];
      }
    },
    screening: {
      intro: say('固定电子温度，调节电子密度。若密度变为 4 倍，德拜长度和球内平均电子数分别怎样变化？',
                 'Hold electron temperature fixed. If the density quadruples, what happens to the Debye length and the number of electrons in a Debye sphere?'),
      limit: say('在弱耦合热平衡近似下，λ_D ∝ 1/√nₑ，N_D ∝ nₑλ_D³。圆圈表示长度尺度，实际屏蔽没有锐利边界。',
                 'For weak coupling in thermal equilibrium, λ_D ∝ 1/√nₑ and N_D ∝ nₑλ_D³. The circle shows a length scale. Screening has no sharp boundary.'),
      draw(ratio) {
        const length = 1/Math.sqrt(ratio), radius = 88*length;
        const svg = dot(320,115,radius,'#dfba87') + line(320,115,320+radius,115) +
          dot(320,115,14,'#bdd8d0') + label(320,121,'+','middle') + label(330+radius,122,'λ_D');
        return [svg, `nₑ/n₀ = ${ratio.toFixed(1)}   ·   λ_D/λ_D₀ = ${length.toFixed(3)}   ·   N_D/N_D₀ = ${(ratio*length**3).toFixed(3)}`];
      }
    },
    universe: {
      intro: say('保持光度不变。把距离加倍，单位面积接收的能量通量怎样变化？',
                 'Keep luminosity fixed. Double the distance. How does the energy flux received per unit area change?'),
      limit: say('假定欧氏空间、各向同性辐射且没有吸收。高红移下需要使用适当的宇宙学距离。',
                 'Assume Euclidean space, isotropic emission and no absorption. At high redshift use an appropriate cosmological distance.'),
      draw(distance) {
        const flux = 1/distance**2;
        return [axes('d/d₀ (1–10)', 'F/F₀ (0–1)') + curve(u => 1/(1+9*u)**2, 180) + point((distance-1)/9,flux),
          `d/d₀ = ${distance.toFixed(1)}   ·   F/F₀ = ${flux.toFixed(4)}`];
      }
    },
    seismic: {
      intro: say('设 P 波速为 6 km/s，S 波速为 3 km/s。两波同时出发，圆点标出台站收到它们的时刻。若震源距加倍，两点的时间差怎样变？',
                 'P and S waves leave together at 6 and 3 km/s. The dots mark their arrivals at the station. If the source distance doubles, what happens to the time gap?'),
      limit: say('横轴从发震时刻开始计时。均匀固体中假设两波沿同一直线传播，只比较走时，不表示振幅或震级。',
                 'Time starts at the earthquake origin. Both waves follow the same straight path through a uniform solid. The chart compares travel times only.'),
      draw(distance) {
        const p = distance/6, s = distance/3;
        const x = t => 60 + t*26;
        let svg = label(60, 26, say('发震后时间（s）','Time since origin (s)'));
        for (let t = 0; t <= 20; t += 5) {
          svg += line(x(t), 42, x(t), 184, grid, 1) + label(x(t), 210, t, 'middle');
        }
        svg += label(24, 74, 'P') + line(x(0), 68, x(p), 68, green, 5) + dot(x(p), 68, 7, green) +
          label(24, 159, 'S') + line(x(0), 153, x(s), 153, orange, 5) + dot(x(s), 153, 7, orange) +
          line(x(p), 110, x(s), 110, grid) + line(x(p), 78, x(p), 117, grid, 2) + line(x(s), 103, x(s), 143, grid, 2);
        return [svg, `d = ${distance} km   ·   t_P = ${p.toFixed(2)} s   ·   t_S = ${s.toFixed(2)} s   ·   Δt = ${(s-p).toFixed(2)} s`];
      }
    },
    diffusion: {
      intro: say('固定一维扩散系数 D = 1 μm²/s。要使均方根位移加倍，时间需要变成原来的几倍？',
                 'In one dimension set D = 1 μm²/s. By what factor must time increase to double the rms displacement?'),
      limit: say('从原点开始自由扩散，无漂移。阴影向左右各延伸一个均方根位移，仍有粒子可能出现在阴影之外。',
                 'Free diffusion starts at the origin with no drift. Shading extends one rms displacement each way. Particles can also lie beyond it.'),
      draw(t) {
        const rms = Math.sqrt(2*t), radius = 50*rms;
        const svg = `<rect x="${320-radius}" y="70" width="${2*radius}" height="100" fill="#c4dacf"/>` +
          line(60,120,580,120,grid,2) + line(320,45,320,183,orange,2) + label(320,210,'x = 0','middle');
        return [svg, `t = ${t.toFixed(1)} s   ·   ⟨x⟩ = 0   ·   ⟨x²⟩ = ${(2*t).toFixed(1)} μm²   ·   √⟨x²⟩ = ${rms.toFixed(3)} μm`];
      }
    },
    ode: {
      intro: say('取 x(0) = 1，比较衰减系数 k = 0 和 k = 1 s⁻¹ 时的解。',
                 'Set x(0) = 1 and compare the solutions at k = 0 and k = 1 s⁻¹.'),
      limit: say('仅展示常系数方程 dx/dt = −kx 的精确解。k = 0 时 x 保持初值，没有有限的衰减时间常数。',
                 'Exact solution of dx/dt = −kx for constant k. At k = 0, x remains at its initial value and has no finite decay time.'),
      draw(k) {
        const tau = k === 0 ? say('无衰减','No decay') : `τ = ${(1/k).toFixed(2)} s`;
        return [axes('t (0–5 s)', 'x (0–1)') + curve(u => Math.exp(-5*k*u)),
          `k = ${k.toFixed(2)} s⁻¹   ·   ${tau}   ·   x(5 s) = ${Math.exp(-5*k).toFixed(5)}`];
      }
    },
    numerical: {
      intro: say('取 dx/dt = −kx，k = 1 s⁻¹，x(0) = 1。把每秒步数从 1 调到 2 再到 4，比较 3 s 时的误差。',
                 'Set dx/dt = −kx, k = 1 s⁻¹ and x(0) = 1. Compare errors at 3 s using 1, 2 and 4 steps per second.'),
      limit: say('用显式欧拉法逐步计算 xₙ₊₁ = (1−kΔt)xₙ。绿色为数值解，橙色为精确解。误差还取决于方程和算法。',
                 'Explicit Euler uses xₙ₊₁ = (1−kΔt)xₙ. Green shows the approximation and orange the exact solution. Error also depends on the equation and algorithm.'),
      draw(steps) {
        const dt = 1/steps, exact = Math.exp(-3);
        const pts = [[50,40]];
        let x = 1;
        for (let i = 1; i <= 3*steps; i++) {
          x *= 1-dt;
          pts.push([50 + 520*i/(3*steps), 190 - 150*x]);
        }
        const svg = axes('t (0–3 s)', 'x (0–1)') + curve(u => Math.exp(-3*u), 100, orange) + trace(pts);
        return [svg, `Δt ≈ ${dt.toFixed(3)} s   ·   ${say('数值解','Euler')} ≈ ${x.toFixed(5)}   ·   ${say('精确解','Exact')} ≈ ${exact.toFixed(5)}   ·   ${say('绝对误差','Absolute error')} ≈ ${Math.abs(x-exact).toFixed(5)}`];
      }
    },
    measurement: {
      intro: say('单次测量的标准差为 2 mm。从 4 次独立测量开始，试着把平均值的标准误差减半。',
                 'The single-measurement standard deviation is 2 mm. Start with 4 independent measurements and try to halve the standard error of the mean.'),
      limit: say('假设测量独立同分布。曲线连接整数样本量处的值。重复测量无法自动消除零点偏差。',
                 'Measurements are independent and identically distributed. The line connects integer sample sizes. Repetition cannot remove a zero offset.'),
      draw(n) {
        const error = 2/Math.sqrt(n);
        const svg = axes('N (4–40)', say('平均值标准误差','Standard error') + ' (0–1 mm)') +
          curve(u => 2/Math.sqrt(4+36*u), 36) + point((n-4)/36, error);
        return [svg, `N = ${n}   ·   ${say('平均值标准误差','Standard error')} ≈ ${error.toFixed(3)} mm`];
      }
    }
  };

  document.querySelectorAll('.lab').forEach(el => {
    const model = labs[el.dataset.demo];
    const slider = el.querySelector('input'), svg = el.querySelector('svg');
    const output = el.querySelector('output'), result = el.querySelector('.lab-result');
    const digits = (slider.step.split('.')[1] || '').length;
    el.querySelector('.lab-intro').textContent = model.intro;
    el.querySelector('.lab-limit').textContent = model.limit;
    function update() {
      const value = slider.valueAsNumber;
      const [drawing, description] = model.draw(value);
      output.value = value.toFixed(digits);
      svg.innerHTML = drawing;
      svg.setAttribute('aria-label', description);
      result.textContent = description;
    }
    slider.addEventListener('input', update);
    window.addEventListener('pageshow', update);
    update();
  });
})();
