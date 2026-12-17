// Biblioteca visual (SVG animado Pose A <-> Pose B) e guia passo a passo para cada exercício
(function (root) {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpPt(p1, p2, t) {
    if (!p1 && !p2) return null;
    if (!p1) return p2;
    if (!p2) return p1;
    return [Math.round(lerp(p1[0], p2[0], t) * 10) / 10, Math.round(lerp(p1[1], p2[1], t) * 10) / 10];
  }

  // Coordenadas no viewBox 0 0 280 160 (chão padrão em y = 138)
  const POSE_TEMPLATES = {
    pushup: {
      labelA: '1. Prancha Alta (Braços Estendidos)',
      labelB: '2. Descida Controlada (Cotovelos 45°)',
      props: ['floor'],
      poseA: { head: [215, 68], shoulder: [195, 78], elbow: [195, 108], hand: [195, 138], hip: [130, 96], knee: [82, 117], ankle: [42, 138] },
      poseB: { head: [218, 104], shoulder: [195, 112], elbow: [176, 110], hand: [195, 138], hip: [130, 121], knee: [82, 130], ankle: [42, 138] }
    },
    pushup_knees: {
      labelA: '1. Apoio nos Joelhos (Tronco Alinhado)',
      labelB: '2. Peito Próximo ao Solo',
      props: ['floor'],
      poseA: { head: [212, 74], shoulder: [192, 84], elbow: [192, 111], hand: [192, 138], hip: [134, 108], knee: [94, 138], ankle: [60, 124] },
      poseB: { head: [214, 106], shoulder: [192, 114], elbow: [174, 112], hand: [192, 138], hip: [134, 124], knee: [94, 138], ankle: [60, 124] }
    },
    pushup_incline: {
      labelA: '1. Mãos no Sofá/Cadeira',
      labelB: '2. Peito na Borda do Apoio',
      props: ['floor', 'bench_right'],
      poseA: { head: [204, 48], shoulder: [188, 60], elbow: [198, 82], hand: [208, 102], hip: [128, 92], knee: [84, 115], ankle: [44, 138] },
      poseB: { head: [222, 68], shoulder: [206, 80], elbow: [186, 88], hand: [208, 102], hip: [136, 104], knee: [88, 121], ankle: [44, 138] }
    },
    pushup_decline: {
      labelA: '1. Pés Elevados no Sofá',
      labelB: '2. Descida Controlada (Peitoral Superior)',
      props: ['floor', 'bench_left'],
      poseA: { head: [222, 92], shoulder: [200, 96], elbow: [200, 117], hand: [200, 138], hip: [136, 95], knee: [92, 96], ankle: [52, 98] },
      poseB: { head: [224, 116], shoulder: [200, 120], elbow: [180, 116], hand: [200, 138], hip: [136, 109], knee: [92, 104], ankle: [52, 98] }
    },
    pike_pushup: {
      labelA: '1. V Invertido (Quadril Alto)',
      labelB: '2. Cabeça Avança à Frente das Mãos',
      props: ['floor'],
      poseA: { head: [176, 84], shoulder: [164, 72], elbow: [178, 105], hand: [192, 138], hip: [122, 42], knee: [92, 90], ankle: [64, 138] },
      poseB: { head: [212, 118], shoulder: [190, 104], elbow: [172, 116], hand: [192, 138], hip: [130, 50], knee: [96, 94], ankle: [64, 138] }
    },
    pike_elevated: {
      labelA: '1. Pés no Sofá em L Invertido',
      labelB: '2. Descida Vertical de Ombros',
      props: ['floor', 'bench_left'],
      poseA: { head: [190, 86], shoulder: [178, 72], elbow: [186, 105], hand: [194, 138], hip: [148, 36], knee: [100, 68], ankle: [54, 98] },
      poseB: { head: [208, 120], shoulder: [188, 106], elbow: [172, 116], hand: [194, 138], hip: [154, 48], knee: [104, 74], ankle: [54, 98] }
    },
    chair_dip: {
      labelA: '1. Braços Estendidos na Borda',
      labelB: '2. Cotovelos a 90° (Costas Rentes)',
      props: ['floor', 'bench_left'],
      poseA: { head: [110, 44], shoulder: [104, 62], elbow: [92, 80], hand: [80, 98], hip: [120, 102], knee: [165, 118], ankle: [210, 138] },
      poseB: { head: [112, 72], shoulder: [106, 90], elbow: [82, 92], hand: [80, 98], hip: [122, 126], knee: [168, 130], ankle: [210, 138] }
    },
    floor_skullcrusher: {
      labelA: '1. Prancha com Mãos à Frente',
      labelB: '2. Antebraços Tocam o Solo',
      props: ['floor'],
      poseA: { head: [212, 76], shoulder: [192, 84], elbow: [202, 111], hand: [212, 138], hip: [128, 100], knee: [84, 119], ankle: [42, 138] },
      poseB: { head: [206, 106], shoulder: [184, 114], elbow: [190, 138], hand: [222, 138], hip: [124, 120], knee: [82, 129], ankle: [42, 138] }
    },
    floor_slide_pull: {
      labelA: '1. Braços Estendidos na Toalha (Prono)',
      labelB: '2. Puxada Deslizante (Cotovelos nas Costelas)',
      props: ['floor', 'towel_floor'],
      poseA: { head: [152, 118], shoulder: [168, 124], elbow: [198, 130], hand: [230, 136], hip: [106, 130], knee: [70, 134], ankle: [34, 136] },
      poseB: { head: [186, 112], shoulder: [202, 118], elbow: [186, 128], hand: [230, 136], hip: [142, 128], knee: [106, 133], ankle: [68, 136] }
    },
    supine_elbow_row: {
      labelA: '1. Deitado (Cotovelos Cravados no Solo)',
      labelB: '2. Peito Alto Esmagando Escápulas',
      props: ['floor'],
      poseA: { head: [72, 122], shoulder: [94, 128], elbow: [110, 136], hand: [126, 114], hip: [148, 132], knee: [190, 102], ankle: [216, 138] },
      poseB: { head: [80, 96], shoulder: [100, 104], elbow: [110, 136], hand: [124, 112], hip: [148, 128], knee: [190, 102], ankle: [216, 138] }
    },
    ytw_prone: {
      labelA: '1. Y — Braços Estendidos Acima (Pausa 2s)',
      labelB: '2. W — Cotovelos Recolhidos Esmagando Costas',
      props: ['floor', 'front_label'],
      poseA: { head: [140, 56], shoulder: [118, 72], elbow: [102, 46], hand: [86, 24], shoulder2: [162, 72], elbow2: [178, 46], hand2: [194, 24], hip: [140, 116], knee: [124, 138], ankle: [156, 138] },
      poseB: { head: [140, 52], shoulder: [118, 72], elbow: [92, 92], hand: [86, 62], shoulder2: [162, 72], elbow2: [188, 92], hand2: [194, 62], hip: [140, 116], knee: [124, 138], ankle: [156, 138] }
    },
    swimmer_prone: {
      labelA: '1. Braços Estendidos à Frente',
      labelB: '2. Arco Amplo Até Próximo ao Quadril',
      props: ['floor'],
      poseA: { head: [194, 112], shoulder: [174, 122], elbow: [204, 120], hand: [236, 118], hip: [114, 128], knee: [76, 132], ankle: [40, 136] },
      poseB: { head: [194, 110], shoulder: [174, 120], elbow: [142, 114], hand: [112, 118], hip: [114, 128], knee: [76, 132], ankle: [40, 136] }
    },
    towel_row_door: {
      labelA: '1. Corpo Inclinado Segurando a Toalha',
      labelB: '2. Peito Puxado em Direção às Mãos',
      props: ['floor', 'wall_right'],
      poseA: { head: [130, 54], shoulder: [142, 68], elbow: [176, 72], hand: [212, 76], hip: [160, 102], knee: [182, 120], ankle: [204, 138] },
      poseB: { head: [172, 48], shoulder: [184, 64], elbow: [166, 82], hand: [212, 76], hip: [184, 100], knee: [194, 119], ankle: [204, 138] }
    },
    table_row: {
      labelA: '1. Braços Estendidos sob a Mesa',
      labelB: '2. Peito Toca a Borda da Mesa',
      props: ['floor', 'table_top'],
      poseA: { head: [184, 86], shoulder: [170, 94], elbow: [172, 74], hand: [174, 56], hip: [122, 114], knee: [86, 126], ankle: [50, 138] },
      poseB: { head: [192, 64], shoulder: [174, 68], elbow: [154, 78], hand: [174, 56], hip: [126, 98], knee: [88, 118], ankle: [50, 138] }
    },
    towel_curl: {
      labelA: '1. Toalha Sob a Coxa/Pé (Base)',
      labelB: '2. Tração Máxima de Bíceps (Cotovelo Fixo)',
      props: ['floor', 'towel_leg'],
      poseA: { head: [120, 44], shoulder: [120, 62], elbow: [124, 88], hand: [152, 102], hip: [122, 104], knee: [166, 100], ankle: [172, 138] },
      poseB: { head: [120, 44], shoulder: [120, 62], elbow: [124, 88], hand: [142, 76], hip: [122, 104], knee: [166, 88], ankle: [174, 130] }
    },
    squat: {
      labelA: '1. Em Pé (Postura Firme)',
      labelB: '2. Descida Controlada (Quadril Abaixo/90°)',
      props: ['floor'],
      poseA: { head: [142, 26], shoulder: [140, 44], elbow: [158, 62], hand: [176, 62], hip: [138, 86], knee: [140, 112], ankle: [138, 138] },
      poseB: { head: [146, 54], shoulder: [136, 70], elbow: [162, 74], hand: [186, 72], hip: [110, 106], knee: [156, 104], ankle: [138, 138] }
    },
    bulgarian: {
      labelA: '1. Pé de Trás Apoiado no Sofá',
      labelB: '2. Joelho de Trás Desce Rumo ao Solo',
      props: ['floor', 'bench_left'],
      poseA: { head: [148, 28], shoulder: [146, 46], elbow: [148, 70], hand: [148, 86], hip: [144, 84], knee: [168, 110], ankle: [168, 138], knee2: [112, 104], ankle2: [72, 98] },
      poseB: { head: [154, 48], shoulder: [148, 66], elbow: [150, 88], hand: [150, 104], hip: [140, 104], knee: [172, 108], ankle: [168, 138], knee2: [116, 128], ankle2: [72, 98] }
    },
    lunge: {
      labelA: '1. Em Pé (Passo Firme)',
      labelB: '2. Passo para Trás (Joelhos a 90°)',
      props: ['floor'],
      poseA: { head: [144, 26], shoulder: [142, 44], elbow: [142, 68], hand: [142, 86], hip: [140, 84], knee: [142, 112], ankle: [142, 138], knee2: [138, 112], ankle2: [138, 138] },
      poseB: { head: [146, 46], shoulder: [142, 64], elbow: [144, 86], hand: [144, 102], hip: [138, 102], knee: [170, 106], ankle: [170, 138], knee2: [116, 128], ankle2: [86, 138] }
    },
    pistol_wedge: {
      labelA: '1. Em 1 Perna (Calço Sob Calcanhar)',
      labelB: '2. Descida Unilateral Controlada',
      props: ['floor', 'wedge'],
      poseA: { head: [138, 28], shoulder: [138, 46], elbow: [162, 54], hand: [186, 54], hip: [136, 84], knee: [138, 112], ankle: [136, 134], knee2: [158, 108], ankle2: [166, 130] },
      poseB: { head: [144, 62], shoulder: [134, 78], elbow: [166, 78], hand: [194, 76], hip: [114, 114], knee: [154, 108], ankle: [136, 134], knee2: [162, 118], ankle2: [196, 118] }
    },
    glute_bridge: {
      labelA: '1. Deitado (Pés Firmes no Solo)',
      labelB: '2. Quadril Alto Contrai Glúteo 2s',
      props: ['floor'],
      poseA: { head: [66, 124], shoulder: [88, 130], elbow: [108, 134], hand: [134, 136], hip: [136, 134], knee: [176, 102], ankle: [194, 138] },
      poseB: { head: [66, 126], shoulder: [88, 130], elbow: [108, 134], hand: [134, 136], hip: [136, 98], knee: [176, 98], ankle: [194, 138] }
    },
    glute_bridge_single: {
      labelA: '1. 1 Perna Elevada (Base no Solo)',
      labelB: '2. Sobe Quadril Nivelado em 1 Perna',
      props: ['floor'],
      poseA: { head: [66, 124], shoulder: [88, 130], elbow: [108, 134], hand: [134, 136], hip: [136, 134], knee: [176, 102], ankle: [194, 138], knee2: [170, 96], ankle2: [204, 72] },
      poseB: { head: [66, 126], shoulder: [88, 130], elbow: [108, 134], hand: [134, 136], hip: [136, 98], knee: [176, 98], ankle: [194, 138], knee2: [174, 74], ankle2: [208, 46] }
    },
    hamstring_slide: {
      labelA: '1. Ponte com Calcanhares na Toalha',
      labelB: '2. Estende e Puxa Deslizando no Solo',
      props: ['floor', 'towel_feet'],
      poseA: { head: [62, 126], shoulder: [84, 130], elbow: [104, 134], hand: [128, 136], hip: [130, 104], knee: [168, 104], ankle: [182, 136] },
      poseB: { head: [62, 126], shoulder: [84, 130], elbow: [104, 134], hand: [128, 136], hip: [130, 114], knee: [178, 124], ankle: [224, 136] }
    },
    hinge: {
      labelA: '1. Em Pé (Coluna Neutra)',
      labelB: '2. Dobradiça de Quadril (Alongando Posterior)',
      props: ['floor'],
      poseA: { head: [138, 26], shoulder: [138, 44], elbow: [140, 68], hand: [142, 88], hip: [136, 84], knee: [138, 112], ankle: [138, 138] },
      poseB: { head: [188, 56], shoulder: [172, 64], elbow: [168, 88], hand: [166, 112], hip: [118, 82], knee: [134, 112], ankle: [138, 138] }
    },
    calf_raise: {
      labelA: '1. Calcanhar Alongado Abaixo do Degrau',
      labelB: '2. Subida Máxima na Ponta dos Pés',
      props: ['floor', 'step'],
      poseA: { head: [140, 26], shoulder: [140, 44], elbow: [140, 68], hand: [140, 86], hip: [138, 84], knee: [138, 110], ankle: [132, 134] },
      poseB: { head: [140, 18], shoulder: [140, 36], elbow: [140, 60], hand: [140, 78], hip: [138, 76], knee: [138, 102], ankle: [138, 122] }
    },
    wall_sit: {
      labelA: '1. Costas Totalmente Coladas na Parede',
      labelB: '2. Joelhos a 90° (Isometria Firme)',
      props: ['floor', 'wall_left'],
      poseA: { head: [98, 46], shoulder: [94, 62], elbow: [108, 78], hand: [122, 84], hip: [94, 96], knee: [136, 98], ankle: [138, 138] },
      poseB: { head: [98, 48], shoulder: [94, 64], elbow: [108, 80], hand: [122, 86], hip: [94, 98], knee: [136, 98], ankle: [138, 138] }
    },
    superman: {
      labelA: '1. Deitado de Bruços no Solo',
      labelB: '2. Braços e Pernas Elevados (Glúteo Firme)',
      props: ['floor'],
      poseA: { head: [192, 124], shoulder: [172, 128], elbow: [200, 132], hand: [228, 136], hip: [118, 132], knee: [80, 135], ankle: [44, 136] },
      poseB: { head: [196, 104], shoulder: [174, 116], elbow: [202, 104], hand: [232, 92], hip: [118, 130], knee: [78, 118], ankle: [42, 102] }
    },
    plank: {
      labelA: '1. Antebraços e Pontas dos Pés no Solo',
      labelB: '2. Tensão Máxima (Glúteo e Abdômen Travados)',
      props: ['floor'],
      poseA: { head: [212, 96], shoulder: [190, 104], elbow: [190, 134], hand: [218, 136], hip: [128, 114], knee: [84, 126], ankle: [42, 138] },
      poseB: { head: [214, 94], shoulder: [192, 102], elbow: [190, 134], hand: [218, 136], hip: [130, 112], knee: [84, 125], ankle: [42, 138] }
    },
    shoulder_tap: {
      labelA: '1. Prancha Alta (Quadril Firme)',
      labelB: '2. Toca Ombro Oposto Sem Balançar',
      props: ['floor'],
      poseA: { head: [212, 68], shoulder: [192, 78], elbow: [192, 108], hand: [192, 138], hip: [128, 96], knee: [84, 117], ankle: [42, 138] },
      poseB: { head: [212, 68], shoulder: [192, 78], elbow: [192, 108], hand: [192, 138], elbow2: [184, 96], hand2: [190, 78], hip: [128, 96], knee: [84, 117], ankle: [42, 138] }
    },
    hollow_body: {
      labelA: '1. Lombar Colada no Chão (Base)',
      labelB: '2. Formato Canoa (Pernas e Ombros Elevados)',
      props: ['floor'],
      poseA: { head: [80, 122], shoulder: [100, 130], elbow: [92, 112], hand: [86, 94], hip: [148, 132], knee: [176, 104], ankle: [204, 104] },
      poseB: { head: [76, 104], shoulder: [98, 118], elbow: [70, 102], hand: [44, 88], hip: [146, 132], knee: [188, 120], ankle: [228, 104] }
    },
    side_plank: {
      labelA: '1. Antebraço Abaixo do Ombro',
      labelB: '2. Quadril Alto e Tronco Reto',
      props: ['floor'],
      poseA: { head: [204, 90], shoulder: [188, 98], elbow: [188, 134], hand: [210, 136], hip: [130, 122], knee: [88, 130], ankle: [48, 138] },
      poseB: { head: [206, 74], shoulder: [188, 84], elbow: [188, 134], hand: [210, 136], hip: [128, 104], knee: [88, 121], ankle: [48, 138] }
    },
    leg_raise: {
      labelA: '1. Pernas Baixas Sem Tocar o Solo',
      labelB: '2. Elevação a 90° (Lombar Firme)',
      props: ['floor'],
      poseA: { head: [66, 124], shoulder: [88, 130], elbow: [108, 134], hand: [132, 136], hip: [142, 132], knee: [186, 130], ankle: [228, 128] },
      poseB: { head: [66, 124], shoulder: [88, 130], elbow: [108, 134], hand: [132, 136], hip: [142, 132], knee: [142, 92], ankle: [142, 50] }
    },
    dead_bug: {
      labelA: '1. Braços e Joelhos a 90° (Lombar Colada)',
      labelB: '2. Estende Braço e Perna Opostos Sem Descolar Lombar',
      props: ['floor'],
      poseA: { head: [76, 124], shoulder: [98, 130], elbow: [98, 102], hand: [98, 76], hip: [148, 132], knee: [148, 96], ankle: [184, 96] },
      poseB: { head: [76, 124], shoulder: [98, 130], elbow: [70, 122], hand: [42, 118], hip: [148, 132], knee: [188, 126], ankle: [228, 122], knee2: [148, 96], ankle2: [184, 96] }
    },
    l_sit: {
      labelA: '1. Mãos no Solo Empurrando Ombros p/ Baixo',
      labelB: '2. Quadril e Pernas Fora do Chão',
      props: ['floor'],
      poseA: { head: [122, 56], shoulder: [122, 74], elbow: [124, 106], hand: [124, 138], hip: [126, 130], knee: [164, 114], ankle: [198, 138] },
      poseB: { head: [122, 46], shoulder: [122, 64], elbow: [122, 100], hand: [122, 138], hip: [126, 106], knee: [164, 96], ankle: [196, 104] }
    },
    frog_stand: {
      labelA: '1. Mãos Abertas + Joelhos nos Cotovelos',
      labelB: '2. Inclina à Frente e Tira os Pés (Equilíbrio nos Dedos)',
      props: ['floor'],
      poseA: { head: [176, 86], shoulder: [158, 94], elbow: [154, 116], hand: [160, 138], hip: [124, 104], knee: [146, 112], ankle: [110, 138] },
      poseB: { head: [194, 88], shoulder: [170, 94], elbow: [158, 116], hand: [160, 138], hip: [128, 88], knee: [152, 108], ankle: [104, 104] }
    },
    handstand: {
      labelA: '1. Subida Controlada de Frente p/ Parede',
      labelB: '2. Alinhamento Vertical Empurrando o Chão',
      props: ['floor', 'wall_right'],
      poseA: { head: [186, 116], shoulder: [182, 106], elbow: [184, 122], hand: [184, 138], hip: [164, 70], knee: [176, 46], ankle: [198, 36] },
      poseB: { head: [196, 116], shoulder: [196, 104], elbow: [196, 121], hand: [196, 138], hip: [198, 68], knee: [200, 44], ankle: [202, 20] }
    },
    mountain_climber: {
      labelA: '1. Prancha Alta Firme',
      labelB: '2. Joelho Alternado Até o Peito (Sem Subir Quadril)',
      props: ['floor'],
      poseA: { head: [212, 68], shoulder: [192, 78], elbow: [192, 108], hand: [192, 138], hip: [128, 96], knee: [84, 117], ankle: [42, 138] },
      poseB: { head: [212, 68], shoulder: [192, 78], elbow: [192, 108], hand: [192, 138], hip: [128, 96], knee: [156, 108], ankle: [132, 132], knee2: [84, 117], ankle2: [42, 138] }
    },
    burpee: {
      labelA: '1. Agacha + Prancha/Flexão no Solo',
      labelB: '2. Volta Pés e Estende Corpo/Salto',
      props: ['floor'],
      poseA: { head: [212, 92], shoulder: [192, 100], elbow: [190, 120], hand: [192, 138], hip: [130, 112], knee: [84, 125], ankle: [42, 138] },
      poseB: { head: [140, 22], shoulder: [140, 40], elbow: [132, 26], hand: [130, 12], hip: [140, 82], knee: [142, 108], ankle: [140, 130] }
    },
    step_jack: {
      labelA: '1. Pés Juntos e Braços ao Lado',
      labelB: '2. Passo Lateral + Braços Acima da Cabeça',
      props: ['floor'],
      poseA: { head: [140, 28], shoulder: [124, 46], elbow: [118, 70], hand: [116, 92], shoulder2: [156, 46], elbow2: [162, 70], hand2: [164, 92], hip: [140, 86], knee: [132, 112], ankle: [130, 138], knee2: [148, 112], ankle2: [150, 138] },
      poseB: { head: [140, 28], shoulder: [124, 46], elbow: [104, 32], hand: [92, 16], shoulder2: [156, 46], elbow2: [176, 32], hand2: [188, 16], hip: [140, 86], knee: [114, 112], ankle: [96, 138], knee2: [166, 112], ankle2: [184, 138] }
    },
    reverse_plank: {
      labelA: '1. Sentado (Mãos Atrás do Tronco)',
      labelB: '2. Quadril Alto Alinhando Ombros e Tornozelos',
      props: ['floor'],
      poseA: { head: [90, 68], shoulder: [94, 86], elbow: [82, 112], hand: [70, 138], hip: [116, 132], knee: [168, 134], ankle: [220, 136] },
      poseB: { head: [84, 72], shoulder: [96, 86], elbow: [84, 112], hand: [72, 138], hip: [148, 108], knee: [186, 122], ankle: [224, 136] }
    },
    lat_pulldown: {
      labelA: '1. Braços Estendidos Acima (Escápulas Altas)',
      labelB: '2. Puxa Cotovelos p/ Baixo Até a Altura do Peito',
      props: ['floor', 'pulley_high'],
      poseA: { head: [140, 52], shoulder: [140, 68], elbow: [144, 44], hand: [148, 22], hip: [138, 108], knee: [174, 108], ankle: [176, 138] },
      poseB: { head: [140, 52], shoulder: [140, 68], elbow: [136, 92], hand: [152, 68], hip: [138, 108], knee: [174, 108], ankle: [176, 138] }
    },
    seated_row: {
      labelA: '1. Braços à Frente (Coluna Neutra)',
      labelB: '2. Puxa ao Abdômen Esmagando Escápulas',
      props: ['floor', 'pulley_mid'],
      poseA: { head: [108, 48], shoulder: [110, 66], elbow: [142, 74], hand: [176, 78], hip: [112, 108], knee: [152, 106], ankle: [184, 124] },
      poseB: { head: [104, 48], shoulder: [106, 66], elbow: [86, 86], hand: [122, 88], hip: [112, 108], knee: [152, 106], ankle: [184, 124] }
    },
    face_pull: {
      labelA: '1. Braços Estendidos na Polia Alta',
      labelB: '2. Puxa Corda p/ Testa Abrindo Cotovelos',
      props: ['floor', 'pulley_mid'],
      poseA: { head: [114, 30], shoulder: [114, 48], elbow: [146, 48], hand: [180, 48], hip: [114, 86], knee: [116, 112], ankle: [114, 138] },
      poseB: { head: [114, 30], shoulder: [114, 48], elbow: [98, 44], hand: [126, 32], hip: [114, 86], knee: [116, 112], ankle: [114, 138] }
    },
    bench_press: {
      labelA: '1. Braços Estendidos Acima do Peito',
      labelB: '2. Descida Controlada Até o Peito',
      props: ['floor', 'bench_flat'],
      poseA: { head: [80, 90], shoulder: [102, 98], elbow: [104, 72], hand: [106, 46], hip: [150, 100], knee: [186, 102], ankle: [192, 138] },
      poseB: { head: [80, 90], shoulder: [102, 98], elbow: [104, 112], hand: [106, 82], hip: [150, 100], knee: [186, 102], ankle: [192, 138] }
    },
    lateral_raise: {
      labelA: '1. Halteres ao Lado do Quadril',
      labelB: '2. Eleva Braços Até a Linha dos Ombros',
      props: ['floor'],
      poseA: { head: [140, 28], shoulder: [124, 46], elbow: [118, 70], hand: [116, 92], shoulder2: [156, 46], elbow2: [162, 70], hand2: [164, 92], hip: [140, 86], knee: [132, 112], ankle: [132, 138], knee2: [148, 112], ankle2: [148, 138] },
      poseB: { head: [140, 28], shoulder: [124, 46], elbow: [94, 48], hand: [68, 52], shoulder2: [156, 46], elbow2: [186, 48], hand2: [212, 52], hip: [140, 86], knee: [132, 112], ankle: [132, 138], knee2: [148, 112], ankle2: [148, 138] }
    },
    bicep_curl: {
      labelA: '1. Braço Estendido (Cotovelo Colado)',
      labelB: '2. Flexão Completa Sem Balançar Ombro',
      props: ['floor'],
      poseA: { head: [138, 26], shoulder: [136, 44], elbow: [138, 70], hand: [140, 94], hip: [136, 86], knee: [138, 112], ankle: [138, 138] },
      poseB: { head: [138, 26], shoulder: [136, 44], elbow: [138, 70], hand: [158, 50], hip: [136, 86], knee: [138, 112], ankle: [138, 138] }
    },
    tricep_pushdown: {
      labelA: '1. Cotovelo Fixo (Antebraço a 90°)',
      labelB: '2. Extensão Total Para Baixo',
      props: ['floor', 'pulley_high'],
      poseA: { head: [124, 28], shoulder: [124, 46], elbow: [132, 70], hand: [160, 62], hip: [122, 86], knee: [124, 112], ankle: [124, 138] },
      poseB: { head: [124, 28], shoulder: [124, 46], elbow: [132, 70], hand: [142, 98], hip: [122, 86], knee: [124, 112], ankle: [124, 138] }
    },
    leg_press: {
      labelA: '1. Joelhos Flexionados (Sem Tirar Lombar)',
      labelB: '2. Empurra Plataforma Sem Travar Joelhos',
      props: ['floor'],
      poseA: { head: [84, 90], shoulder: [94, 108], elbow: [104, 120], hand: [122, 120], hip: [124, 124], knee: [152, 84], ankle: [188, 72] },
      poseB: { head: [84, 90], shoulder: [94, 108], elbow: [104, 120], hand: [122, 120], hip: [124, 124], knee: [166, 98], ankle: [210, 64] }
    },
    leg_extension: {
      labelA: '1. Sentado (Joelhos a 90°)',
      labelB: '2. Estende Pernas e Segura 1s no Topo',
      props: ['floor', 'bench_left'],
      poseA: { head: [108, 44], shoulder: [106, 62], elbow: [110, 86], hand: [116, 102], hip: [114, 102], knee: [154, 102], ankle: [154, 136] },
      poseB: { head: [108, 44], shoulder: [106, 62], elbow: [110, 86], hand: [116, 102], hip: [114, 102], knee: [154, 102], ankle: [198, 100] }
    },
    leg_curl: {
      labelA: '1. Pernas Estendidas à Frente',
      labelB: '2. Flexiona Joelhos (Retorno Lento 3s)',
      props: ['floor', 'bench_left'],
      poseA: { head: [108, 44], shoulder: [106, 62], elbow: [110, 86], hand: [116, 102], hip: [114, 102], knee: [156, 100], ankle: [198, 98] },
      poseB: { head: [108, 44], shoulder: [106, 62], elbow: [110, 86], hand: [116, 102], hip: [114, 102], knee: [156, 100], ankle: [148, 136] }
    },
    hip_thrust: {
      labelA: '1. Escápulas no Banco (Quadril Baixo)',
      labelB: '2. Elevação Máxima + Pausa 1s no Topo',
      props: ['floor', 'bench_left'],
      poseA: { head: [84, 72], shoulder: [98, 86], elbow: [112, 98], hand: [128, 108], hip: [126, 122], knee: [168, 98], ankle: [176, 138] },
      poseB: { head: [86, 70], shoulder: [98, 86], elbow: [114, 90], hand: [134, 88], hip: [138, 88], knee: [178, 90], ankle: [178, 138] }
    },
    cable_kickback: {
      labelA: '1. Tronco Levemente Inclinado (Apoio Firme)',
      labelB: '2. Coice Para Trás Sem Girar a Lombar',
      props: ['floor', 'pulley_mid'],
      poseA: { head: [170, 42], shoulder: [158, 56], elbow: [172, 64], hand: [188, 66], hip: [128, 82], knee: [128, 110], ankle: [128, 138], knee2: [122, 110], ankle2: [118, 134] },
      poseB: { head: [170, 42], shoulder: [158, 56], elbow: [172, 64], hand: [188, 66], hip: [128, 82], knee: [128, 110], ankle: [128, 138], knee2: [92, 98], ankle2: [56, 102] }
    },
    crunch: {
      labelA: '1. Costas no Solo / Carga na Corda',
      labelB: '2. Flexão Real da Coluna (Costelas p/ Quadril)',
      props: ['floor'],
      poseA: { head: [76, 122], shoulder: [96, 128], elbow: [86, 114], hand: [78, 112], hip: [142, 132], knee: [178, 102], ankle: [198, 138] },
      poseB: { head: [106, 86], shoulder: [114, 104], elbow: [124, 94], hand: [114, 82], hip: [142, 132], knee: [178, 102], ankle: [198, 138] }
    }
  };

  function buildPropSvg(props) {
    if (!Array.isArray(props)) return '';
    let out = '';
    if (props.includes('floor')) {
      out += `<line x1="16" y1="140" x2="264" y2="140" stroke="var(--border-subtle)" stroke-width="2" stroke-linecap="round" />`;
    }
    if (props.includes('bench_left')) {
      out += `<rect x="28" y="98" width="66" height="42" rx="6" fill="var(--bg-elevated)" stroke="var(--border-subtle)" stroke-width="1.5" />`;
    }
    if (props.includes('bench_right')) {
      out += `<rect x="192" y="102" width="60" height="38" rx="6" fill="var(--bg-elevated)" stroke="var(--border-subtle)" stroke-width="1.5" />`;
    }
    if (props.includes('bench_flat')) {
      out += `<rect x="74" y="106" width="96" height="10" rx="4" fill="var(--bg-elevated)" stroke="var(--border-subtle)" stroke-width="1.5" />`;
      out += `<line x1="90" y1="116" x2="90" y2="140" stroke="var(--border-subtle)" stroke-width="3" />`;
      out += `<line x1="154" y1="116" x2="154" y2="140" stroke="var(--border-subtle)" stroke-width="3" />`;
    }
    if (props.includes('table_top')) {
      out += `<rect x="148" y="46" width="76" height="9" rx="3" fill="var(--bg-elevated)" stroke="var(--border-subtle)" stroke-width="1.5" />`;
      out += `<line x1="214" y1="55" x2="214" y2="140" stroke="var(--border-subtle)" stroke-width="3" />`;
    }
    if (props.includes('wall_left')) {
      out += `<line x1="82" y1="20" x2="82" y2="140" stroke="var(--border-subtle)" stroke-width="3" />`;
    }
    if (props.includes('wall_right')) {
      out += `<line x1="216" y1="16" x2="216" y2="140" stroke="var(--border-subtle)" stroke-width="3" />`;
    }
    if (props.includes('step')) {
      out += `<rect x="116" y="128" width="48" height="12" rx="3" fill="var(--bg-elevated)" stroke="var(--border-subtle)" stroke-width="1.5" />`;
    }
    if (props.includes('wedge')) {
      out += `<polygon points="122,140 150,140 122,131" fill="var(--amber)" opacity="0.75" />`;
    }
    if (props.includes('towel_floor')) {
      out += `<rect x="216" y="135" width="32" height="5" rx="2.5" fill="var(--accent)" opacity="0.8" />`;
    }
    if (props.includes('towel_feet')) {
      out += `<rect x="172" y="135" width="60" height="5" rx="2.5" fill="var(--accent)" opacity="0.8" />`;
    }
    if (props.includes('towel_leg')) {
      out += `<path d="M144 96 Q166 116 174 98" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="3 2" />`;
    }
    if (props.includes('pulley_high')) {
      out += `<line x1="158" y1="12" x2="158" y2="42" stroke="var(--text-muted)" stroke-width="1.5" stroke-dasharray="3 2" />`;
    }
    if (props.includes('pulley_mid')) {
      out += `<line x1="186" y1="68" x2="232" y2="68" stroke="var(--text-muted)" stroke-width="1.5" stroke-dasharray="3 2" />`;
    }
    return out;
  }

  function renderPoseSvg(poseKey, tRaw) {
    const tpl = POSE_TEMPLATES[poseKey] || POSE_TEMPLATES.pushup;
    const t = Math.max(0, Math.min(1, Number(tRaw) || 0));
    const A = tpl.poseA;
    const B = tpl.poseB;

    const pt = (k) => lerpPt(A[k], B[k], t);
    const head = pt('head');
    const shoulder = pt('shoulder');
    const elbow = pt('elbow');
    const hand = pt('hand');
    const hip = pt('hip');
    const knee = pt('knee');
    const ankle = pt('ankle');

    const shoulder2 = pt('shoulder2');
    const elbow2 = pt('elbow2');
    const hand2 = pt('hand2');
    const knee2 = pt('knee2');
    const ankle2 = pt('ankle2');

    let backLimbs = '';
    if (knee2 && ankle2) {
      backLimbs += `<polyline points="${hip[0]},${hip[1]} ${knee2[0]},${knee2[1]} ${ankle2[0]},${ankle2[1]}" fill="none" stroke="var(--text-muted)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.6" />`;
    }
    if (shoulder2 && elbow2 && hand2) {
      backLimbs += `<polyline points="${shoulder2[0]},${shoulder2[1]} ${elbow2[0]},${elbow2[1]} ${hand2[0]},${hand2[1]}" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" />`;
    } else if (elbow2 && hand2) {
      backLimbs += `<polyline points="${shoulder[0]},${shoulder[1]} ${elbow2[0]},${elbow2[1]} ${hand2[0]},${hand2[1]}" fill="none" stroke="var(--accent)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.8" />`;
    }

    const frontLimbs = `
      <line x1="${shoulder[0]}" y1="${shoulder[1]}" x2="${hip[0]}" y2="${hip[1]}" stroke="var(--text-primary)" stroke-width="6.5" stroke-linecap="round" />
      <polyline points="${hip[0]},${hip[1]} ${knee[0]},${knee[1]} ${ankle[0]},${ankle[1]}" fill="none" stroke="var(--text-secondary)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="${shoulder[0]},${shoulder[1]} ${elbow[0]},${elbow[1]} ${hand[0]},${hand[1]}" fill="none" stroke="var(--accent)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
    `;

    const joints = [
      `<circle cx="${head[0]}" cy="${head[1]}" r="9" fill="var(--bg-card)" stroke="var(--text-primary)" stroke-width="3" />`,
      `<circle cx="${shoulder[0]}" cy="${shoulder[1]}" r="3.5" fill="var(--accent)" />`,
      `<circle cx="${hip[0]}" cy="${hip[1]}" r="3.5" fill="var(--text-primary)" />`,
      `<circle cx="${hand[0]}" cy="${hand[1]}" r="3" fill="var(--accent)" />`
    ].join('');

    return `
      <svg viewBox="0 0 280 154" width="100%" height="154" role="img" aria-label="Demonstração visual do exercício">
        ${buildPropSvg(tpl.props)}
        ${backLimbs}
        ${frontLimbs}
        ${joints}
      </svg>
    `;
  }

  // Guias detalhados por exercício
  const EXERCISE_GUIDES = {
    // CALISTENIA CASA — EMPURRAR
    ex_cali_flexao_joelhos: {
      pose: 'pushup_knees',
      steps: [
        'Apoie joelhos e mãos no chão (mãos um pouco mais largas que os ombros) formando linha reta do joelho até a cabeça.',
        'Desça em 2s levando o peito em direção ao meio das mãos com os cotovelos apontados a ~45° para trás.',
        'Empurre o chão com firmeza até estender os braços sem deixar a lombar afundar.'
      ],
      avoid: 'Abrir os cotovelos a 90° em T ou deixar o quadril cair antes do peito.',
      breathing: 'Inspire descendo, expire empurrando para subir.'
    },
    ex_cali_flexao_inclinada: {
      pose: 'pushup_incline',
      steps: [
        'Apoie as mãos na borda firme do sofá ou cadeira encostada na parede, corpo alinhado dos pés aos ombros.',
        'Desça devagar (2s) até o peito quase tocar a borda do apoio, cotovelos a ~45°.',
        'Suba empurrando firme mantendo abdômen e glúteos contraídos.'
      ],
      avoid: 'Apoiar em móvel que escorregue ou arquear a lombar durante a descida.',
      breathing: 'Inspire na descida, expire na subida.'
    },
    ex_cali_flexao_padrao: {
      pose: 'pushup',
      steps: [
        'Entre em prancha alta com mãos alinhadas abaixo dos ombros e dedos bem abertos no chão.',
        'Desça contando 2–3s com cotovelos a 45° até o peito ficar a ~2 dedos do solo e pause 1s sem relaxar.',
        'Empurre forte estendendo os cotovelos completamente sem perder o alinhamento do quadril.'
      ],
      avoid: 'Encurtar a amplitude (não descer até perto do chão) ou deixar o pescoço cair.',
      breathing: 'Inspire descendo, segure na pausa e expire empurrando.'
    },
    ex_cali_flexao_diamante: {
      pose: 'pushup',
      steps: [
        'Em posição de flexão, aproxime as mãos abaixo do centro do peito formando um triângulo/diamante (ou afaste 2–3 cm se o punho pesar).',
        'Desça controlando os cotovelos rentes ao tronco até o peito quase tocar as mãos.',
        'Empurre usando bastante o tríceps e o miolo do peitoral até estender.'
      ],
      avoid: 'Posicionar as mãos na linha do rosto (sobrecarrega ombros e punhos).',
      breathing: 'Inspire na descida, expire estendendo os braços.'
    },
    ex_cali_flexao_declinada: {
      pose: 'pushup_decline',
      steps: [
        'Apoie os pés no sofá/cadeira e as mãos no chão mantendo tronco reto e core travado.',
        'Desça devagar levando a parte superior do peito em direção ao espaço entre as mãos.',
        'Empurre forte retornando ao topo sem deixar a lombar ceder.'
      ],
      avoid: 'Deixar o quadril afundar por falta de contração abdominal.',
      breathing: 'Inspire descendo, expire na subida.'
    },
    ex_cali_flexao_pike: {
      pose: 'pike_pushup',
      steps: [
        'Suba o quadril formando um V invertido com o corpo (peso concentrado nos ombros).',
        'Flexione os cotovelos para trás levando o topo da cabeça À FRENTE das mãos (formando um triângulo entre cabeça e mãos).',
        'Empurre o chão para voltar ao V invertido empurrando os ombros para cima.'
      ],
      avoid: 'Descer a cabeça entre as mãos em linha reta (vira flexão comum em vez de ombro).',
      breathing: 'Inspire descendo à frente, expire empurrando.'
    },
    ex_cali_pike_elevado: {
      pose: 'pike_elevated',
      steps: [
        'Coloque os pés no sofá e aproxime as mãos até o tronco ficar quase vertical (em L invertido).',
        'Desça devagar levando a cabeça à frente das mãos em direção a um travesseiro/chão.',
        'Empurre verticalmente até estender totalmente os braços e empurrar os ombros para cima.'
      ],
      avoid: 'Abrir os cotovelos demais para fora ou dobrar a lombar.',
      breathing: 'Inspire na descida, expire na subida vertical.'
    },
    ex_cali_flexao_arqueiro: {
      pose: 'pushup',
      steps: [
        'Afaste as mãos bem além da largura dos ombros com os dedos apontados ligeiramente para fora.',
        'Desça jogando ~75–80% do peso para um braço enquanto o outro braço fica estendido ao lado.',
        'Empurre voltando ao centro e alterne o lado na repetição seguinte.'
      ],
      avoid: 'Encolher o ombro até a orelha ou girar o quadril de lado.',
      breathing: 'Inspire descendo para o lado, expire subindo.'
    },
    ex_cali_pseudo_planche_pushup: {
      pose: 'pushup',
      steps: [
        'Apoie as mãos no solo na linha do umbigo com os dedos voltados para fora/trás.',
        'Incline os ombros bem à frente dos punhos antes de começar a descer.',
        'Mantenha essa inclinação à frente durante toda a descida e subida.'
      ],
      avoid: 'Voltar o corpo para trás na subida (perdendo a tensão de ombro anterior).',
      breathing: 'Inspire na descida, expire mantendo a inclinação.'
    },
    ex_cali_mergulho_cadeira: {
      pose: 'chair_dip',
      steps: [
        'Apoie as mãos na borda da cadeira/sofá encostada na parede, dedos para frente e costas rentes ao assento.',
        'Com pernas estendidas (ou dobradas para facilitar), desça devagar (3s) até os cotovelos chegarem a ~90°.',
        'Empurre de volta focando no tríceps sem deixar os ombros rolarem para frente.'
      ],
      avoid: 'Afastar o quadril da cadeira ou descer além do limite confortável do ombro.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_cali_extensao_triceps_chao: {
      pose: 'floor_skullcrusher',
      steps: [
        'Comece em prancha com as mãos ligeiramente à frente da linha dos ombros.',
        'Flexione somente os cotovelos (apontados para trás) até os antebraços encostarem no chão.',
        'Estenda os cotovelos empurrando pelas palmas até voltar à prancha.'
      ],
      avoid: 'Deixar os cotovelos abrirem para os lados ou ceder o quadril.',
      breathing: 'Inspire descendo os antebraços, expire estendendo.'
    },

    // CALISTENIA CASA — PUXAR
    ex_cali_puxada_deslizante_chao: {
      pose: 'floor_slide_pull',
      steps: [
        'Em piso liso, deite de bruços com os braços estendidos à frente e as mãos apoiadas sobre uma toalha ou pano.',
        'Trave abdômen e glúteos, pressione as mãos no chão e PUXE o corpo para frente levando os cotovelos em direção às costelas/quadril.',
        'Segure 1s contraindo os dorsais no pico e deslize de volta estendendo os braços com controle.'
      ],
      avoid: 'Impulsionar com os pés ou arquear a lombar em vez de puxar pelos cotovelos.',
      breathing: 'Expire puxando o corpo à frente, inspire retornando.'
    },
    ex_cali_remada_chao_cotovelo: {
      pose: 'supine_elbow_row',
      steps: [
        'Deite de costas com os joelhos dobrados, pés firmes no chão e cotovelos apoiados ao lado do tronco a ~45°.',
        'Crave os cotovelos no chão e empurre o solo para erguer o peito/parte superior das costas, esmagando as escápulas atrás por 2s.',
        'Desça devagar controlando o retorno sem relaxar totalmente os ombros.'
      ],
      avoid: 'Jogar o quadril para cima (como ponte) ou forçar a cabeça/pescoço.',
      breathing: 'Expire empurrando os cotovelos no solo, inspire descendo.'
    },
    ex_cali_ytw_chao: {
      pose: 'ytw_prone',
      steps: [
        'Deite de bruços com a testa apoiada numa toalha dobrada (pescoço relaxado) e polegares apontados para o teto.',
        'Suba os braços estendidos formando Y (segure 2s no alto), passe para T lateral (segure 2s) e recolha em W esmagando as escápulas (segure 2s).',
        'Apenas após completar Y → T → W encoste as mãos no chão para contar 1 repetição.'
      ],
      avoid: 'Fazer rápido encostando no chão entre as letras ou levantar o tronco forçando a lombar.',
      breathing: 'Respiração contínua e calma durante os 2s de cada letra.'
    },
    ex_cali_anjo_reverso_chao: {
      pose: 'swimmer_prone',
      steps: [
        'Deitado de bruços com testa apoiada e glúteos contraídos, tire levemente os braços do solo à frente da cabeça.',
        'Desenhe um arco amplo e lento levando os braços pelas laterais até perto dos quadris (sem tocar o chão).',
        'Retorne pelo mesmo arco mantendo as escápulas ativas durante toda a série.'
      ],
      avoid: 'Despencar os braços no chão ou tensionar o trapézio superior/pescoço.',
      breathing: 'Expire abrindo o arco atrás, inspire voltando à frente.'
    },
    ex_cali_remada_australiana_mesa: {
      pose: 'table_row',
      steps: [
        'Entre debaixo de uma mesa firme e segure a borda com as duas mãos.',
        'Mantenha o corpo alinhado e puxe o peito em direção à borda segurando 1s no topo.',
        'Desça controlando até estender os braços.'
      ],
      avoid: 'Usar mesa instável ou puxar deixando o quadril cair.',
      breathing: 'Expire puxando, inspire descendo.'
    },
    ex_cali_remada_toalha_porta: {
      pose: 'towel_row_door',
      steps: [
        'Prenda a toalha firme na maçaneta dupla do lado que a porta fecha contra o batente.',
        'Incline o corpo para trás estendendo os braços e puxe o tronco levando os cotovelos rentes ao corpo.',
        'Controle a volta estendendo totalmente os braços.'
      ],
      avoid: 'Puxar no sentido em que a porta abre ou balançar o quadril.',
      breathing: 'Expire puxando, inspire voltando.'
    },
    ex_cali_rosca_toalha_isometrica: {
      pose: 'towel_curl',
      steps: [
        'Sentado ou em pé com 1 pé apoiado, passe uma toalha por baixo da coxa ou do pé.',
        'Mantenha os cotovelos colados às costelas e puxe a toalha para cima com força máxima contínua pelos segundos da meta.',
        'Respire sem travar o ar mantendo tensão constante no bíceps.'
      ],
      avoid: 'Jogar os ombros para trás ou usar a lombar em vez de travar os cotovelos.',
      breathing: 'Respiração ritmada durante toda a isometria.'
    },
    ex_cali_rosca_toalha_dinamica: {
      pose: 'towel_curl',
      steps: [
        'Sentado, passe a toalha sob uma coxa; a própria perna oferece resistência controlada.',
        'Puxe a toalha com os bíceps flexionando os cotovelos fixos até o topo.',
        'Resista com os braços enquanto a perna empurra devagar na descida (3–4s).'
      ],
      avoid: 'Descolar os cotovelos do tronco ou perder o controle na descida.',
      breathing: 'Expire puxando para cima, inspire descendo.'
    },

    // CALISTENIA CASA — PERNAS & GLÚTEOS
    ex_cali_agachamento_tempo: {
      pose: 'squat',
      steps: [
        'Pés na largura dos ombros, pontas levemente para fora e calcanhares firmes no solo.',
        'Desça contando 3s empurrando os joelhos para fora até passar ou chegar a 90°, pause 1s embaixo mantendo tensão.',
        'Suba firme sem relaxar no topo para ir direto à próxima repetição.'
      ],
      avoid: 'Deixar os joelhos fecharem para dentro ou tirar os calcanhares do chão.',
      breathing: 'Inspire descendo em 3s, segure 1s, expire subindo.'
    },
    ex_cali_agachamento_sumo: {
      pose: 'squat',
      steps: [
        'Afaste os pés bem além dos ombros com pontas apontadas a ~45°.',
        'Desça mantendo o tronco ereto e empurrando os joelhos na direção dos dedos, pausando 2s embaixo.',
        'Suba empurrando pelo calcanhar e contraindo glúteos e parte interna da coxa.'
      ],
      avoid: 'Inclinar demais o tronco para frente ou deixar o joelho cair para dentro.',
      breathing: 'Inspire na descida, pause 2s, expire subindo.'
    },
    ex_cali_bulgaro_sofa: {
      pose: 'bulgarian',
      steps: [
        'Apoie o peito de um pé no sofá atrás de você e dê um passo confortável à frente com a outra perna.',
        'Desça em 3s levando o joelho de trás em direção ao chão, concentrando ~85% do peso na perna da frente.',
        'Empurre pelo meio do pé/calcanhar da frente para subir.'
      ],
      avoid: 'Fazer força empurrando o sofá com o pé de trás ou deixar o joelho da frente fechar.',
      breathing: 'Inspire descendo em 3s, expire empurrando com a perna da frente.'
    },
    ex_cali_afundo_reverso: {
      pose: 'lunge',
      steps: [
        'Em pé, dê um passo longo para trás mantendo o tronco firme e levemente inclinado à frente.',
        'Desça com controle até ambos os joelhos formarem ~90° sem bater o joelho de trás no chão.',
        'Empurre com a perna da frente trazendo o pé de trás para a posição inicial.'
      ],
      avoid: 'Dar passo curto demais (fazendo o joelho avançar em excesso) ou desequilibrar em linha reta.',
      breathing: 'Inspire dando o passo atrás e descendo, expire subindo.'
    },
    ex_cali_pistol_assistido: {
      pose: 'pistol_wedge',
      steps: [
        'Antes de iniciar, faça 30s de mobilidade de tornozelo na parede. Coloque um livro fino (2–3 cm) sob o calcanhar se ele costumar sair do chão.',
        'Com apoio leve na porta (ou descendo até sentar no sofá — Box Pistol), estenda uma perna à frente.',
        'Desça devagar mantendo o calcanhar 100% plantado no calço/chão e suba empurrando com controle.'
      ],
      avoid: 'Tirar o calcanhar do apoio ou arredondar a lombar no fundo da descida.',
      breathing: 'Inspire descendo controlado, expire subindo.'
    },
    ex_cali_ponte_gluteo: {
      pose: 'glute_bridge',
      steps: [
        'Deitado de costas, joelhos dobrados e pés próximos ao quadril (calcanhares firmes no solo).',
        'Empurre o chão pelos calcanhares elevando o quadril e aperte forte os glúteos por 2s no topo com costelas fechadas.',
        'Desça devagar até quase encostar no chão e suba novamente.'
      ],
      avoid: 'Arquear a lombar jogando a barriga para o teto em vez de contrair o glúteo.',
      breathing: 'Expire subindo e segurando 2s, inspire descendo.'
    },
    ex_cali_ponte_gluteo_unilateral: {
      pose: 'glute_bridge_single',
      steps: [
        'Deitado como na ponte, estenda ou eleve uma perna mantendo a outra firmemente apoiada pelo calcanhar.',
        'Suba o quadril empurrando o solo com 1 perna mantendo os dois ossinhos do quadril nivelados.',
        'Segure 1s no topo e desça controlado; complete as reps de um lado antes de trocar.'
      ],
      avoid: 'Deixar o quadril rodar/cair para o lado da perna que está no ar.',
      breathing: 'Expire subindo em 1 perna, inspire descendo.'
    },
    ex_cali_hamstring_slide: {
      pose: 'hamstring_slide',
      steps: [
        'Deitado de costas em piso liso com uma toalha ou meias sob os calcanhares, eleve o quadril em ponte.',
        'Mantendo o quadril alto e glúteo contraído, deslize os calcanhares à frente até quase estender os joelhos.',
        'Puxe os calcanhares de volta dobrando os joelhos sem deixar o quadril tocar o chão.'
      ],
      avoid: 'Deixar o quadril cair enquanto desliza (transfere tensão para a lombar).',
      breathing: 'Inspire deslizando à frente, expire puxando de volta.'
    },
    ex_cali_good_morning_unilateral: {
      pose: 'hinge',
      steps: [
        'Em pé apoiado em 1 perna com joelho levemente destravado, mantenha a coluna reta.',
        'Incline o tronco à frente enquanto estende a perna livre para trás formando um T (avião).',
        'Sinta alongar o posterior da perna de apoio e volte contraindo o glúteo.'
      ],
      avoid: 'Girar o quadril para abrir lateralmente ou arredondar as costas.',
      breathing: 'Inspire inclinando à frente, expire retornando.'
    },
    ex_cali_panturrilha_degrau: {
      pose: 'calf_raise',
      steps: [
        'Apoie a ponta dos pés em um degrau/batente firme (com uma mão na parede para equilíbrio).',
        'Desça os calcanhares o máximo possível alongando por 2s embaixo.',
        'Suba até a altura máxima na ponta dos dedos e segure 1s em cima antes de descer.'
      ],
      avoid: 'Quicar rápido sem pausa embaixo nem em cima.',
      breathing: 'Inspire alongando embaixo, expire subindo.'
    },

    // ISOMETRIA & CORE + CONDICIONAMENTO
    ex_cali_wall_sit: {
      pose: 'wall_sit',
      steps: [
        'Encoste totalmente costas e lombar na parede e deslize para baixo até os joelhos formarem 90°.',
        'Alinhe joelhos sobre os tornozelos e mantenha as mãos fora das coxas (ao lado ou cruzadas no peito).',
        'Sustente a posição pelo tempo da meta respirando normalmente.'
      ],
      avoid: 'Apoiar os braços nas coxas ou deixar o ângulo do joelho muito alto (fácil demais).',
      breathing: 'Respiração contínua pelo nariz e boca.'
    },
    ex_cali_superman_hold: {
      pose: 'superman',
      steps: [
        'Deite de bruços olhando para o chão (pescoço neutro), braços estendidos à frente.',
        'Contraia glúteos e costas para elevar suavemente peito, braços e pernas alguns centímetros do solo.',
        'Mantenha a isometria contínua focando nos glúteos e eretores sem forçar demais a lombar.'
      ],
      avoid: 'Olhar para frente levantando a cabeça (tensiona cervical) ou dobrar demais os joelhos.',
      breathing: 'Respiração curta e controlada sem prender o ar.'
    },
    ex_cali_prancha_rkc: {
      pose: 'plank',
      steps: [
        'Entre em prancha nos antebraços com cotovelos sob os ombros e pés juntos ou na largura do quadril.',
        'Contraia glúteos e coxas com força máxima e faça força isométrica puxando os cotovelos na direção dos pés (sem movê-los).',
        'Mantenha a pelve levemente encaixada (retroversão) até o fim do tempo ou antes da lombar afundar.'
      ],
      avoid: 'Deixar a barriga/lombar cair ou fazer prancha passiva sem contrair glúteo.',
      breathing: 'Expirações curtas e fortes mantendo o abdômen travado.'
    },
    ex_cali_prancha_toque_ombro: {
      pose: 'shoulder_tap',
      steps: [
        'Assuma prancha alta (mãos no chão, pés ligeiramente afastados para estabilidade).',
        'Trave abdômen e glúteos, tire uma mão e toque o ombro oposto com calma sem deixar o quadril balançar.',
        'Retorne a mão ao chão e alterne o lado controlando o giro do tronco.'
      ],
      avoid: 'Balançar o quadril de um lado para o outro em alta velocidade.',
      breathing: 'Expire a cada toque no ombro.'
    },
    ex_cali_hollow_body_hold: {
      pose: 'hollow_body',
      steps: [
        'Deitado de costas, pressione a LOMBAR 100% contra o chão (sem passar a mão por baixo).',
        'Tire escápulas e cabeça do chão e estenda braços e pernas na altura mais baixa em que a lombar continue colada.',
        'Se a lombar começar a descolar, suba um pouco mais as pernas ou dobre levemente os joelhos.'
      ],
      avoid: 'Abaixar demais as pernas deixando a lombar arquear e sair do chão.',
      breathing: 'Respiração controlada mantendo as costelas abaixadas.'
    },
    ex_cali_prancha_lateral: {
      pose: 'side_plank',
      steps: [
        'Deite de lado com o cotovelo exatamente abaixo do ombro e pés empilhados (ou um à frente do outro).',
        'Empurre o chão com o antebraço elevando o quadril até formar uma linha reta dos pés à cabeça.',
        'Sustente sem deixar o quadril afundar e repita pelo mesmo tempo do outro lado.'
      ],
      avoid: 'Afundar o ombro de apoio em direção à orelha ou girar o tronco para frente.',
      breathing: 'Respire firme mantendo o abdômen lateral contraído.'
    },
    ex_cali_elevacao_pernas_chao: {
      pose: 'leg_raise',
      steps: [
        'Deitado de costas com lombar firme no solo (mãos ao lado ou levemente sob a borda do quadril se precisar).',
        'Suba as pernas estendidas até próximo de 90° usando o abdômen.',
        'Desça lentamente em 2–3s parando alguns centímetros antes de os calcanhares tocarem o chão.'
      ],
      avoid: 'Encostar os pés no chão para descansar ou deixar a lombar arquear na descida.',
      breathing: 'Expire subindo as pernas, inspire controlando a descida.'
    },
    ex_cali_dead_bug: {
      pose: 'dead_bug',
      steps: [
        'Deitado de costas, cole a lombar no chão e eleve braços estendidos e joelhos dobrados a 90°.',
        'Estenda lentamente um braço para trás e a perna OPOSTA à frente, sem deixar a lombar sair do solo.',
        'Expire trazendo de volta ao centro e alterne os lados com controle.'
      ],
      avoid: 'Fazer rápido com os dois lados sem controlar a respiração ou descolando a lombar.',
      breathing: 'Expire devagar enquanto estende braço e perna.'
    },
    ex_cali_l_sit_chao: {
      pose: 'l_sit',
      steps: [
        'Sentado no chão com pernas à frente, apoie as mãos ao lado dos quadris (ou sobre livros grossos).',
        'Empurre os ombros para baixo (longe das orelhas) tirando o quadril e os pés (ou joelhos flexionados no Tuck) do solo.',
        'Sustente com abdômen e tríceps firmes pelo tempo da meta.'
      ],
      avoid: 'Encolher os ombros para cima perto das orelhas.',
      breathing: 'Respire curto mantendo a depressão dos ombros.'
    },
    ex_cali_frog_stand: {
      pose: 'frog_stand',
      steps: [
        'Coloque uma almofada à frente, agache e apoie as mãos no chão com dedos bem abertos (garra).',
        'Dobre levemente os cotovelos e apoie a parte interna/frente dos joelhos na parte de trás dos braços (tríceps).',
        'Incline o peso à frente devagar até os pés flutuarem. Se equilibrar em blocos de 8–12s, faça pausas curtas de reajuste até somar o tempo alvo; freie quedas à frente pressionando as pontas dos dedos.'
      ],
      avoid: 'Manter braços travados sem apoio para os joelhos ou olhar para trás.',
      breathing: 'Respiração calma e foco no equilíbrio nas pontas dos dedos.'
    },
    ex_cali_handstand_parede: {
      pose: 'handstand',
      steps: [
        'Apoie as mãos a ~20–30 cm da parede e suba caminhando com os pés pela parede (barriga voltada para a parede).',
        'Empurre o chão com os ombros estendendo totalmente os cotovelos, glúteos e abdômen travados.',
        'Para sair, dê um passo lateral com uma mão (pirueta controlada) antes de fadigar.'
      ],
      avoid: 'Deixar a lombar em formato de banana ou ir até a falha total sem saída segura.',
      breathing: 'Respiração contínua mantendo o corpo compacto.'
    },
    ex_cali_mountain_climber: {
      pose: 'mountain_climber',
      steps: [
        'Assuma prancha alta com ombros alinhados exatamente acima dos punhos.',
        'Traga um joelho rápido em direção ao peito e alterne com o outro mantendo o quadril baixo e estável.',
        'Conte o total de joelhadas em ritmo firme e contínuo.'
      ],
      avoid: 'Subir o bumbum alto demais ou jogar os ombros para trás dos punhos.',
      breathing: 'Respiração rítmica e contínua.'
    },
    ex_cali_burpee: {
      pose: 'burpee',
      steps: [
        'Agache primeiro antes de apoiar as mãos no chão (protegendo a lombar).',
        'Leve os pés para trás caindo em prancha (faça flexão completa ou desça o peito se for a versão clássica).',
        'Traga os pés de volta perto das mãos e levante estendendo o corpo (com salto ou sem salto para menor impacto).'
      ],
      avoid: 'Dobrar as costas retas para jogar as mãos no chão sem agachar.',
      breathing: 'Expire ao subir/estender o corpo.'
    },
    ex_cali_polichinelo_baixo_impacto: {
      pose: 'step_jack',
      steps: [
        'Em pé, dê um passo lateral com um pé enquanto eleva os dois braços acima da cabeça.',
        'Volte o pé ao centro descendo os braços e alterne imediatamente para o outro lado (Step Jack sem impacto).',
        'Se preferir mais intensidade sem dor articular, faça o polichinelo tradicional aterrissando macio na ponta dos pés.'
      ],
      avoid: 'Bater o calcanhar pesado no chão ou encolher os ombros.',
      breathing: 'Respiração contínua acompanhando o ritmo.'
    },
    ex_cali_prancha_reversa: {
      pose: 'reverse_plank',
      steps: [
        'Sentado com pernas estendidas à frente, apoie as mãos atrás do tronco (dedos para os lados ou pés).',
        'Empurre o chão abrindo o peito e eleve o quadril até alinhar ombros, quadril e tornozelos.',
        'Contraia glúteos e posterior de ombro sustentando a posição.'
      ],
      avoid: 'Deixar o quadril cair ou travar o pescoço jogando a cabeça totalmente para trás.',
      breathing: 'Respire abrindo o tórax.'
    },

    // ACADEMIA — COSTAS & BÍCEPS
    ex_puxada_alta_aberta_romana: {
      pose: 'lat_pulldown',
      steps: [
        'Ajuste o apoio das coxas, segure a barra e abaixe primeiro os ombros (depressão escapular).',
        'Puxe a barra em direção à parte superior do peito levando os cotovelos para baixo.',
        'Controle a subida estendendo os braços quase por completo sem soltar o peso.'
      ],
      avoid: 'Jogar o tronco muito para trás usando impulso da lombar.',
      breathing: 'Expire puxando para baixo, inspire subindo controlado.'
    },
    ex_remada_maquina_apoio_peito: {
      pose: 'seated_row',
      steps: [
        'Ajuste o banco para que o apoio fique confortável no centro do peito mantendo a coluna ereta.',
        'Puxe as alças para trás levando os cotovelos rentes ao tronco e esmague as escápulas por 1s.',
        'Retorne devagar alongando bem as costas sem tirar o peito do apoio.'
      ],
      avoid: 'Descolar o peito do apoio ou encolher os ombros até as orelhas.',
      breathing: 'Expire puxando, inspire retornando.'
    },
    ex_remada_baixa_triangulo: {
      pose: 'seated_row',
      steps: [
        'Sente com joelhos levemente flexionados, peito aberto e coluna neutra.',
        'Puxe o triângulo em direção ao umbigo esmagando o meio das costas atrás.',
        'Estenda os braços à frente controlando o retorno sem arredondar a lombar.'
      ],
      avoid: 'Balançar o tronco para frente e para trás como gangorra.',
      breathing: 'Expire puxando, inspire estendendo à frente.'
    },
    ex_pulldown_polia_alta: {
      pose: 'lat_pulldown',
      steps: [
        'Em pé diante da polia alta com barra ou corda, incline levemente o tronco mantendo braços quase retos.',
        'Puxe a barra em arco até encostar próximo às coxas contraindo o dorsal.',
        'Retorne devagar mantendo o controle até a linha acima da cabeça.'
      ],
      avoid: 'Dobrar demais os cotovelos transformando em exercício de tríceps.',
      breathing: 'Expire descendo a barra, inspire subindo.'
    },
    ex_rosca_scott_aparelho: {
      pose: 'bicep_curl',
      steps: [
        'Ajuste o banco apoiando toda a parte posterior dos braços no suporte inclinado.',
        'Suba a barra/alça contraindo o bíceps sem desencostar as axilas do apoio.',
        'Desça controlando até quase estender totalmente os cotovelos.'
      ],
      avoid: 'Levantar o quadril ou tirar os cotovelos do banco na subida.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_unilateral_polia_baixa: {
      pose: 'bicep_curl',
      steps: [
        'Fique de lado ou de costas para a polia baixa, cotovelo colado ao corpo.',
        'Flexione o braço levando o pegador em direção ao ombro sem mexer o cotovelo.',
        'Controle a descida resistindo ao cabo e comece sempre pelo braço esquerdo.'
      ],
      avoid: 'Impulsionar com o ombro ou girar o tronco.',
      breathing: 'Expire na subida, inspire na descida.'
    },
    ex_puxada_supinada: {
      pose: 'lat_pulldown',
      steps: ['Segure a barra com palmas voltadas para você na largura dos ombros.', 'Puxe até a parte superior do peito mantendo cotovelos à frente.', 'Suba controlando até alongar os dorsais.'],
      avoid: 'Despencar a barra na volta ou balançar demais o tronco.',
      breathing: 'Expire puxando, inspire subindo.'
    },
    ex_puxada_triangulo_alta: {
      pose: 'lat_pulldown',
      steps: ['Encaixe o triângulo na polia alta e trave os joelhos no apoio.', 'Puxe em direção ao centro do peito mantendo o peito aberto.', 'Retorne estendendo bem os braços acima.'],
      avoid: 'Arredondar os ombros para frente no final da puxada.',
      breathing: 'Expire puxando, inspire voltando.'
    },
    ex_remada_curvada_barra: {
      pose: 'hinge',
      steps: ['Incline o tronco a ~45° com coluna neutra e joelhos destravados.', 'Puxe a barra até a linha do umbigo mantendo cotovelos próximos ao corpo.', 'Desça a barra controlando sem perder a postura das costas.'],
      avoid: 'Arredondar a lombar ou dar trancos com o quadril.',
      breathing: 'Expire puxando, inspire descendo.'
    },
    ex_remada_unilateral_halter: {
      pose: 'hinge',
      steps: ['Apoie mão e joelho livres no banco mantendo costas retas.', 'Puxe o halter em arco na direção do quadril (não reto para o ombro).', 'Desça controlando até alongar a escápula.'],
      avoid: 'Girar o tronco para subir o peso.',
      breathing: 'Expire puxando, inspire descendo.'
    },
    ex_remada_cavalinho: {
      pose: 'seated_row',
      steps: ['Posicione o peito firme no apoio (ou base estável na barra T) e segure as pegadas.', 'Puxe levando os cotovelos atrás e fechando as escápulas.', 'Controle a descida sem soltar o peso.'],
      avoid: 'Subir o tronco ou usar impulso das pernas.',
      breathing: 'Expire puxando, inspire retornando.'
    },
    ex_barra_fixa: {
      pose: 'lat_pulldown',
      steps: ['Segure a barra um pouco além dos ombros e ative as escápulas antes de puxar.', 'Suba até o queixo passar a barra mantendo core e pernas firmes.', 'Desça controlado até estender totalmente os braços.'],
      avoid: 'Balançar as pernas (kipping) ou cortar a descida pela metade.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_lombar_banco: {
      pose: 'hinge',
      steps: ['Ajuste o apoio abaixo da linha do quadril permitindo dobrar livremente.', 'Desça o tronco com coluna neutra sentindo posterior e lombar.', 'Suba até alinhar o corpo contraindo glúteos sem hiperextender demais atrás.'],
      avoid: 'Subir arqueando excessivamente as costas além da linha reta.',
      breathing: 'Inspire descendo, expire subindo.'
    },

    // ACADEMIA — PEITO & TRÍCEPS
    ex_supino_inclinado_articulado: {
      pose: 'bench_press',
      steps: ['Ajuste o banco para que as alças alinhem na parte superior do peito.', 'Feche as escápulas atrás e empurre para frente sem tirar os ombros do encosto.', 'Desça controlando em 2–3s até alongar o peitoral.'],
      avoid: 'Projetar os ombros para frente ao final da repetição.',
      breathing: 'Inspire descendo, expire empurrando.'
    },
    ex_supino_reto_maquina_smith: {
      pose: 'bench_press',
      steps: ['Alinhe a barra/alça com o centro do peito mantendo pés firmes no chão.', 'Desça controlado com cotovelos levemente fechados (~45–60°).', 'Empurre de forma firme até quase estender sem travar os cotovelos com tranco.'],
      avoid: 'Abrir os cotovelos a 90° na linha do pescoço.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_crucifixo_voador_peck_deck: {
      pose: 'bench_press',
      steps: ['Ajuste o assento para mãos alinhadas à altura do peito e cotovelos levemente dobrados.', 'Feche os braços à frente contraindo o peitoral e segure 1s fechado.', 'Abra controlando até sentir alongar sem deixar os ombros virem à frente.'],
      avoid: 'Bater as placas na volta ou encolher os ombros.',
      breathing: 'Expire fechando, inspire abrindo.'
    },
    ex_paralela_maquina_barra_v: {
      pose: 'chair_dip',
      steps: ['Mantenha o tronco firme e empurre para baixo estendendo os cotovelos.', 'Retorne controlando até ~90° nos cotovelos sem deixar os ombros subirem.', 'Foque em manter cotovelos estáveis perto do corpo.'],
      avoid: 'Descer com ombros rolados para frente.',
      breathing: 'Expire empurrando, inspire retornando.'
    },
    ex_triceps_corda_polia_alta: {
      pose: 'tricep_pushdown',
      steps: ['Incline levemente o tronco à frente e trave os cotovelos colados às costelas.', 'Empurre a corda para baixo abrindo as pontas ao final para contrair totalmente o tríceps.', 'Suba controlando até os antebraços passarem de 90° sem mover os cotovelos.'],
      avoid: 'Balançar os cotovelos para frente e para trás usando o ombro.',
      breathing: 'Expire estendendo para baixo, inspire subindo.'
    },
    ex_supino_reto_barra: {
      pose: 'bench_press',
      steps: ['Apoie pés firmes no chão, feche as escápulas no banco e segure a barra além dos ombros.', 'Desça a barra controlada até tocar suavemente o centro do peito.', 'Empurre para cima mantendo punhos alinhados aos antebraços.'],
      avoid: 'Quicar a barra no peito ou desencostar o quadril do banco.',
      breathing: 'Inspire descendo, expire empurrando.'
    },
    ex_supino_reto_halter: {
      pose: 'bench_press',
      steps: ['Deite com escápulas encaixadas e halteres na linha do peito.', 'Desça abrindo os cotovelos a ~45° até os halteres alinharem ao lado do peito.', 'Empurre aproximando os halteres em arco suave no topo.'],
      avoid: 'Bater os halteres com força em cima ou abrir cotovelos a 90°.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_supino_inclinado_halter: {
      pose: 'bench_press',
      steps: ['Ajuste o banco a ~30–45°, apoie pés firmes e encaixe as escápulas.', 'Desça os halteres controladamente até a lateral do peitoral superior.', 'Empurre para cima mantendo os punhos firmes e cotovelos abaixo dos ombros.'],
      avoid: 'Banco inclinado demais (vira foco de ombro) ou descida apressada.',
      breathing: 'Inspire descendo, expire empurrando.'
    },
    ex_supino_inclinado_barra: {
      pose: 'bench_press',
      steps: ['Deite no banco inclinado alinhando a barra acima da parte superior do peito.', 'Desça com controle até próximo à clavícula/peitoral superior.', 'Empurre mantendo o controle sem levantar os ombros do banco.'],
      avoid: 'Descer a barra na direção do pescoço.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_crucifixo_halter: {
      pose: 'bench_press',
      steps: ['Mantenha cotovelos levemente flexionados em ângulo fixo.', 'Abra os braços em arco até sentir bom alongamento no peitoral.', 'Feche em abraço contraindo o peito sem transformar em supino.'],
      avoid: 'Descer os braços abaixo da linha do banco com carga excessiva.',
      breathing: 'Inspire abrindo, expire fechando.'
    },
    ex_crossover_polia_alta: {
      pose: 'tricep_pushdown',
      steps: ['Dê um passo à frente para estabilizar e mantenha cotovelos semiflexionados.', 'Traga os cabos para baixo e para o centro contraindo o peito por 1s.', 'Retorne abrindo os braços controladamente.'],
      avoid: 'Dobrar e estender os cotovelos durante o movimento.',
      breathing: 'Expire fechando, inspire abrindo.'
    },
    ex_crossover_polia_baixa: {
      pose: 'bicep_curl',
      steps: ['Dê um passo à frente segurando as alças na polia baixa com palmas para cima.', 'Suba os braços em arco até a linha superior do peito contraindo peitoral superior.', 'Desça devagar mantendo tensão contínua.'],
      avoid: 'Usar impulso da lombar para subir a carga.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_flexao_braco: {
      pose: 'pushup',
      steps: ['Corpo alinhado em prancha alta, mãos sob os ombros.', 'Desça o peito próximo ao solo com cotovelos a ~45°.', 'Empurre firme retornando à posição inicial.'],
      avoid: 'Deixar o quadril cair.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_paralelas_peito: {
      pose: 'chair_dip',
      steps: ['Segure as barras paralelas e incline levemente o tronco à frente para focar peitoral.', 'Desça até os braços atingirem ~90° com controle.', 'Empurre até estender mantendo ombros baixos.'],
      avoid: 'Encolher o pescoço nos ombros.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_triceps_testa_cross_1polia: {
      pose: 'tricep_pushdown',
      steps: ['De costas para a polia, incline o tronco com braços apontando à frente.', 'Flexione os cotovelos levando as mãos para trás da cabeça mantendo cotovelos fixos.', 'Estenda os cotovelos à frente contraindo o tríceps.'],
      avoid: 'Abrir os cotovelos para fora ou mexer os braços inteiros.',
      breathing: 'Inspire dobrando, expire estendendo.'
    },
    ex_triceps_pulley_barra: {
      pose: 'tricep_pushdown',
      steps: ['Segure a barra reta ou V com cotovelos colados ao tronco.', 'Empurre para baixo até estender totalmente os cotovelos.', 'Retorne devagar até ~90° sem subir os ombros.'],
      avoid: 'Jogar o peso do corpo em cima da barra.',
      breathing: 'Expire descendo, inspire subindo.'
    },
    ex_triceps_testa_barra: {
      pose: 'bench_press',
      steps: ['Deitado no banco, segure a barra W/halteres acima do peito com braços levemente inclinados atrás.', 'Flexione somente os cotovelos levando a carga em direção à testa/atrás da cabeça.', 'Estenda contraindo o tríceps mantendo cotovelos apontados para cima.'],
      avoid: 'Abrir os cotovelos demais para os lados.',
      breathing: 'Inspire descendo, expire estendendo.'
    },
    ex_triceps_frances_halter: {
      pose: 'tricep_pushdown',
      steps: ['Sentado ou em pé, eleve o halter acima da cabeça com cotovelos apontados para o teto.', 'Desça o peso atrás da nuca alongando bem a cabeça longa do tríceps.', 'Estenda os cotovelos para cima sem abrir os braços.'],
      avoid: 'Arquear a lombar para compensar peso alto.',
      breathing: 'Inspire descendo atrás, expire estendendo.'
    },
    ex_triceps_coice: {
      pose: 'cable_kickback',
      steps: ['Incline o tronco e fixe o cotovelo paralelo ao chão ao lado do corpo.', 'Estenda o antebraço totalmente para trás segurando 1s na contração.', 'Retorne devagar até 90° sem abaixar o cotovelo.'],
      avoid: 'Deixar o cotovelo cair ou usar impulso.',
      breathing: 'Expire estendendo atrás, inspire voltando.'
    },

    // ACADEMIA — PERNAS & GLÚTEOS
    ex_leg_press_45_hack: {
      pose: 'leg_press',
      steps: ['Apoie os pés na largura dos ombros e encoste toda a lombar e quadril no assento.', 'Desça controlando até ~90° (ou máxima amplitude SEM tirar a lombar do encosto).', 'Empurre pelos calcanhares/meio do pé sem travar os joelhos no topo.'],
      avoid: 'Descer tanto que o bumbum saia do banco (dobra a lombar).',
      breathing: 'Inspire descendo, expire empurrando.'
    },
    ex_leg_press_horizontal: {
      pose: 'leg_press',
      steps: ['Ajuste o assento para amplitude confortável sem arredondar o quadril.', 'Empurre a plataforma estendendo as pernas quase totalmente.', 'Retorne devagar mantendo joelhos alinhados aos pés.'],
      avoid: 'Deixar os joelhos caírem para dentro.',
      breathing: 'Inspire flexionando, expire empurrando.'
    },
    ex_cadeira_extensora_bilateral: {
      pose: 'leg_extension',
      steps: ['Ajuste o encosto e o rolo acima dos tornozelos alinhando o eixo da máquina ao joelho.', 'Estenda totalmente as pernas e segure 1s contraindo o quadríceps no topo.', 'Desça devagar sem deixar as placas baterem.'],
      avoid: 'Dar trancos com o quadril para subir a carga.',
      breathing: 'Expire estendendo, inspire descendo.'
    },
    ex_cadeira_extensora_unilateral: {
      pose: 'leg_extension',
      steps: ['Execute com uma perna de cada vez mantendo o quadril firme no banco.', 'Estenda por completo segurando 1s no topo.', 'Controle a descida por 2–3s.'],
      avoid: 'Girar o tronco para ajudar a subir.',
      breathing: 'Expire estendendo, inspire descendo.'
    },
    ex_cadeira_ou_mesa_flexora: {
      pose: 'leg_curl',
      steps: ['Alinhe o eixo do aparelho ao joelho e trave o apoio da coxa.', 'Flexione puxando os calcanhares com força máxima contraindo o posterior.', 'Controle a volta por 3s mantendo o quadril colado ao banco.'],
      avoid: 'Levantar o quadril durante a flexão.',
      breathing: 'Expire flexionando, inspire estendendo devagar.'
    },
    ex_cadeira_flexora: {
      pose: 'leg_curl',
      steps: ['Trave bem a almofada sobre as coxas e alinhe os joelhos ao pivô da máquina.', 'Puxe os calcanhares para baixo e para trás com amplitude completa.', 'Suba controlando em 3s na fase excêntrica sem soltar o peso.'],
      avoid: 'Desencostar as costas do encosto para puxar mais peso.',
      breathing: 'Expire puxando para baixo, inspire subindo controlado.'
    },
    ex_mesa_flexora: {
      pose: 'leg_curl',
      steps: ['Deite de bruços com o rolo acima dos calcanhares e quadril pressionado no banco.', 'Puxe os pés em direção aos glúteos sem levantar o quadril.', 'Desça devagar até quase estender os joelhos.'],
      avoid: 'Empinar o quadril na subida.',
      breathing: 'Expire puxando, inspire descendo.'
    },
    ex_flexora_em_pe: {
      pose: 'leg_curl',
      steps: ['Apoie bem a coxa e o tronco no suporte da máquina.', 'Flexione um joelho levando o calcanhar ao glúteo segurando 1s.', 'Desça com controle completo antes de repetir.'],
      avoid: 'Inclinar o tronco para frente a cada repetição.',
      breathing: 'Expire subindo o pé, inspire descendo.'
    },
    ex_cadeira_adutora: {
      pose: 'leg_extension',
      steps: ['Sente com coluna apoiada e ajuste a abertura máxima confortável das pernas.', 'Feche as pernas contraindo a parte interna da coxa e segure 1s fechado.', 'Abra devagar resistindo ao retorno sem bater as placas.'],
      avoid: 'Deixar as placas baterem na abertura.',
      breathing: 'Expire fechando, inspire abrindo.'
    },
    ex_banco_abdutor_cadeira: {
      pose: 'leg_extension',
      steps: ['Sente firme (pode inclinar ligeiramente à frente se desejar mais foco no glúteo médio).', 'Empurre os joelhos para fora abrindo o máximo possível e segure 1s aberto.', 'Retorne controladamente sem perder tensão.'],
      avoid: 'Fazer movimentos curtos e rápidos com impulso.',
      breathing: 'Expire abrindo, inspire fechando.'
    },
    ex_panturrilha_hack_leg: {
      pose: 'calf_raise',
      steps: ['Apoie apenas as pontas dos pés na borda inferior da plataforma.', 'Alongue bem descendo por 1–2s e empurre até a extensão máxima dos tornozelos.', 'Mantenha os joelhos levemente destravados (nunca hiperextendidos).'],
      avoid: 'Fazer repetições curtas quicando o peso.',
      breathing: 'Inspire alongando, expire estendendo.'
    },
    ex_panturrilha_em_pe: {
      pose: 'calf_raise',
      steps: ['Apoie ombros e pontas dos pés alinhados na máquina/degrau.', 'Desça ao máximo alongando por 2s e suba até o pico segurando 1s.', 'Mantenha abdômen firme sem dobrar os joelhos.'],
      avoid: 'Dobrar os joelhos para ajudar a empurrar.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_panturrilha_sentado: {
      pose: 'calf_raise',
      steps: ['Ajuste o apoio sobre as coxas com pontas dos pés no suporte.', 'Desça os calcanhares bem fundo alongando 2s.', 'Suba o máximo possível segurando 1s no topo.'],
      avoid: 'Quicar rápido sem controle.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_agachamento_livre: {
      pose: 'squat',
      steps: ['Apoie a barra no trapézio, respire fundo travando o abdômen (bracing).', 'Desça empurrando o quadril para trás e joelhos para fora até pelo menos 90°.', 'Suba firme empurrando o chão pelo centro dos pés.'],
      avoid: 'Deixar joelhos fecharem (valgo) ou perder a neutralidade da lombar.',
      breathing: 'Inspire e trave em cima, expire ao vencer a subida.'
    },
    ex_agachamento_smith: {
      pose: 'squat',
      steps: ['Apoie a barra no trapézio e posicione os pés ligeiramente à frente da linha da barra.', 'Desça devagar controlando o quadril e mantendo os calcanhares firmes no solo.', 'Suba empurrando pelos calcanhares/meio do pé sem travar os joelhos no topo.'],
      avoid: 'Colocar os pés atrás da linha da barra (sobrecarrega joelhos) ou arredondar a lombar.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_agachamento_hack: {
      pose: 'squat',
      steps: ['Encoste totalmente lombar e ombros no carro da máquina, pés firmes na plataforma.', 'Desça o máximo mantendo calcanhares plantados e lombar apoiada.', 'Empurre para cima sem desencostar o quadril.'],
      avoid: 'Tirar os calcanhares da plataforma no fundo.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_afundo_halter: {
      pose: 'lunge',
      steps: ['Segure os halteres ao lado do corpo e dê um passo firme mantendo tronco estável.', 'Desça levando o joelho de trás perto do chão com joelho da frente alinhado ao pé.', 'Empurre pela perna da frente para retornar ou dar a próxima passada.'],
      avoid: 'Deixar o joelho da frente cair para dentro.',
      breathing: 'Inspire descendo, expire empurrando.'
    },
    ex_agachamento_bulgaro: {
      pose: 'bulgarian',
      steps: ['Apoie o peito de um pé no banco atrás e segure os halteres ao lado do corpo.', 'Desça devagar concentrando a força na perna da frente (tronco levemente à frente para mais glúteo).', 'Empurre pelo calcanhar/meio do pé da frente até subir.'],
      avoid: 'Perder o equilíbrio por alinhar os pés numa linha reta estreita demais.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_stiff_barra: {
      pose: 'hinge',
      steps: ['Segure a barra rente às coxas, joelhos levemente destravados e coluna neutra.', 'Empurre o quadril para trás deslizando a barra junto às pernas até sentir alongar o posterior.', 'Volte contraindo glúteos e posteriores sem puxar com a lombar.'],
      avoid: 'Afastar a barra das pernas ou arredondar as costas.',
      breathing: 'Inspire descendo, expire subindo.'
    },
    ex_stiff_halter: {
      pose: 'hinge',
      steps: ['Segure os halteres próximos às coxas, ombros encaixados atrás e joelhos levemente destravados.', 'Empurre o quadril para trás mantendo a coluna totalmente neutra até abaixo dos joelhos.', 'Suba empurrando o quadril para frente contraindo glúteos e posteriores.'],
      avoid: 'Dobrar a lombar para tentar descer até o chão.',
      breathing: 'Inspire descendo controlado, expire subindo.'
    },
    ex_levantamento_terra: {
      pose: 'hinge',
      steps: ['Posicione os pés firmes sob a barra, trave o abdômen e mantenha a coluna neutra.', 'Empurre o chão com as pernas enquanto mantém a barra rente às canelas e coxas.', 'Finalize travando o quadril com glúteos contraídos sem jogar o tronco para trás.'],
      avoid: 'Puxar com a lombar arredondada ou tirar a barra longe do corpo.',
      breathing: 'Inspire e trave antes de puxar, expire ao finalizar em cima.'
    },
    ex_elevacao_pelvica: {
      pose: 'hip_thrust',
      steps: ['Apoie a ponta inferior das escápulas no banco, pés firmes no chão formando 90° nos joelhos no topo.', 'Empurre pelos calcanhares elevando a barra/almofada e faça retroversão pélvica com pausa de 1s no topo.', 'Desça controladamente mantendo o queixo levemente recolhido (olhando à frente).'],
      avoid: 'Jogar a cabeça para trás e hiperextender a lombar no topo.',
      breathing: 'Expire subindo e pausando 1s, inspire descendo.'
    },
    ex_gluteo_polia: {
      pose: 'cable_kickback',
      steps: ['Prenda a tornozeleira na polia baixa, apoie as mãos na estrutura e incline levemente o tronco.', 'Chute a perna para trás contraindo o glúteo sem girar o quadril nem arquear a lombar.', 'Volte devagar mantendo a tensão no cabo.'],
      avoid: 'Usar impulso da lombar para jogar a perna lá em cima.',
      breathing: 'Expire chutando para trás, inspire voltando.'
    },

    // ACADEMIA — OMBROS, BÍCEPS & ABDÔMEN
    ex_desenvolvimento_aparelho: {
      pose: 'lat_pulldown',
      steps: ['Ajuste o banco para iniciar com as mãos na linha das orelhas/ombros.', 'Empurre para cima estendendo os braços sem encolher o trapézio.', 'Desça devagar controlando até a posição inicial.'],
      avoid: 'Descolar a lombar do encosto.',
      breathing: 'Expire empurrando, inspire descendo.'
    },
    ex_desenvolvimento_halter: {
      pose: 'lat_pulldown',
      steps: ['Com escápulas firmes e cotovelos levemente à frente do tronco, empurre os halteres acima da cabeça.', 'Desça controlando até a linha das orelhas/ombros.', 'Mantenha o abdômen travado o tempo todo.'],
      avoid: 'Arquear a lombar ou abrir os cotovelos totalmente para trás.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_desenvolvimento_barra: {
      pose: 'lat_pulldown',
      steps: ['Segure a barra na altura da parte superior do peito, glúteos e abdômen travados.', 'Empurre a barra verticalmente passando perto do rosto e encaixando a cabeça à frente no topo.', 'Desça controlado até a posição inicial.'],
      avoid: 'Inclinar demais para trás usando as costas.',
      breathing: 'Expire empurrando, inspire descendo.'
    },
    ex_elevacao_lateral_maq_polia: {
      pose: 'lateral_raise',
      steps: ['Mantenha tronco firme (sem roubo), ombros baixos e cotovelos levemente flexionados.', 'Eleve os braços lateralmente até a altura dos ombros liderando pelo cotovelo.', 'Desça devagar resistindo ao movimento até perto do quadril.'],
      avoid: 'Subir os trapézios/ombros em direção às orelhas ou dar impulso com o quadril.',
      breathing: 'Expire elevando, inspire descendo.'
    },
    ex_elevacao_lateral_halter: {
      pose: 'lateral_raise',
      steps: ['Segure os halteres ligeiramente à frente do quadril com cotovelos semidobrados.', 'Suba os braços para os lados até a linha dos ombros (sem balançar o corpo).', 'Desça controlando em 2–3s mantendo tensão no deltoide lateral.'],
      avoid: 'Jogar os pesos para cima usando impulso das pernas.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_elevacao_frontal_halter: {
      pose: 'lateral_raise',
      steps: ['Segure os halteres/polia à frente das coxas com tronco estável.', 'Eleve à frente até a altura dos ombros sem balançar a coluna.', 'Desça devagar até a posição inicial.'],
      avoid: 'Jogar o tronco para trás na subida.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_voador_inverso_face_pull: {
      pose: 'face_pull',
      steps: ['Ajuste na altura dos ombros/rosto e puxe abrindo os cotovelos para trás.', 'Foque na parte posterior dos ombros e entre as escápulas segurando 1s.', 'Retorne com controle sem bater o peso.'],
      avoid: 'Puxar só com os braços encolhendo o pescoço.',
      breathing: 'Expire abrindo/puxando, inspire voltando.'
    },
    ex_crucifixo_inverso_halter: {
      pose: 'hinge',
      steps: ['Incline o tronco bem à frente com coluna reta e halteres pendentes.', 'Abra os braços para os lados focando no posterior de ombro.', 'Desça devagar sem balançar o tronco.'],
      avoid: 'Levantar o tronco a cada repetição.',
      breathing: 'Expire abrindo, inspire descendo.'
    },
    ex_face_pull: {
      pose: 'face_pull',
      steps: ['Ajuste a polia na altura do rosto/peito superior com a corda.', 'Puxe as pontas da corda em direção à testa/orelhas abrindo os cotovelos para fora e girando os punhos para trás.', 'Segure 1s contraindo posterior de ombro e trapézio médio e volte controlando.'],
      avoid: 'Puxar para o peito com cotovelos baixos (vira remada comum) ou jogar o corpo para trás.',
      breathing: 'Expire puxando em direção ao rosto, inspire voltando.'
    },
    ex_remada_alta: {
      pose: 'bicep_curl',
      steps: ['Segure a barra/polia na largura dos ombros e puxe liderando pelos cotovelos até a linha do peito.', 'Mantenha ombros afastados das orelhas.', 'Desça controlando até estender.'],
      avoid: 'Pegada muito fechada subindo até o queixo (pode pinçar ombro).',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_encolhimento_maq_smith: {
      pose: 'calf_raise',
      steps: ['Com braços estendidos, eleve os ombros reto em direção às orelhas.', 'Segure 1s no topo contraindo o trapézio.', 'Desça alongando totalmente sem girar os ombros.'],
      avoid: 'Rodar os ombros em círculos (desnecessário e arriscado).',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_encolhimento_halter: {
      pose: 'calf_raise',
      steps: ['Segure os halteres ao lado do corpo e eleve os ombros verticalmente.', 'Segure 1s no pico da contração.', 'Desça devagar alongando bem.'],
      avoid: 'Dobrar os cotovelos ou girar os ombros.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_direta_polia_baixa: {
      pose: 'bicep_curl',
      steps: ['Segure a barra na polia baixa com cotovelos fixos ao lado do corpo.', 'Suba contraindo o bíceps até o topo sem jogar os cotovelos à frente.', 'Desça devagar resistindo ao cabo.'],
      avoid: 'Balançar a lombar para iniciar a repetição.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_direta_barra: {
      pose: 'bicep_curl',
      steps: ['Segure a barra reta ou W na largura dos ombros com cotovelos colados ao tronco.', 'Flexione os braços até a contração máxima do bíceps.', 'Desça em 2–3s até quase estender.'],
      avoid: 'Impulsionar com o quadril ou levantar os cotovelos à frente.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_alternada_halter: {
      pose: 'bicep_curl',
      steps: ['Em pé ou sentado, mantenha ombros estáveis e cotovelos colados às costelas.', 'Suba um halter de cada vez girando a palma para cima (supinação).', 'Desça controlando totalmente antes de iniciar o outro braço.'],
      avoid: 'Balançar os ombros ou inclinar o tronco de lado.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_martelo_halter: {
      pose: 'bicep_curl',
      steps: ['Segure os halteres ou corda com palmas voltadas uma para a outra (pegada neutra).', 'Suba até o topo mantendo cotovelos fixos ao lado do corpo.', 'Desça devagar mantendo a pegada neutra.'],
      avoid: 'Usar impulso dos ombros.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_inclinada_halter: {
      pose: 'bicep_curl',
      steps: ['Sente no banco a 45° deixando os braços pendurados atrás da linha do tronco.', 'Flexione os cotovelos mantendo-os apontados para baixo.', 'Desça devagar alongando totalmente o bíceps.'],
      avoid: 'Trazer os cotovelos para frente na subida.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_concentrada: {
      pose: 'bicep_curl',
      steps: ['Sentado, apoie a parte de trás do braço firme na parte interna da coxa.', 'Suba o halter concentrando totalmente no bíceps sem mexer o ombro.', 'Desça até estender com controle.'],
      avoid: 'Ajudar com o tronco ou balançar a perna.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_rosca_inversa: {
      pose: 'bicep_curl',
      steps: ['Segure a barra/polia com palmas voltadas para baixo (pegada pronada).', 'Flexione os cotovelos focando em antebraço e braquiorradial.', 'Desça controlando sem dobrar demais os punhos.'],
      avoid: 'Deixar o punho cair ou usar peso que obrigue a roubar.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_abdominal_supra: {
      pose: 'crunch',
      steps: ['Deitado com joelhos dobrados, contraia o abdômen aproximando as costelas do quadril.', 'Eleve apenas a parte superior das costas/escápulas segurando 1s no topo.', 'Desça sem relaxar totalmente a tensão.'],
      avoid: 'Puxar o pescoço com as mãos.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_abdominal_infra: {
      pose: 'leg_raise',
      steps: ['Deitado ou apoiado, eleve as pernas flexionando o quadril e tirando levemente o cóccix do chão.', 'Desça com controle mantendo a lombar firme.', 'Pare antes de perder tensão abdominal.'],
      avoid: 'Arquear a lombar na descida.',
      breathing: 'Expire subindo, inspire descendo.'
    },
    ex_abdominal_polia: {
      pose: 'crunch',
      steps: ['Ajoelhado na polia alta segurando a corda ao lado da cabeça/orelhas.', 'Trave o quadril e faça flexão REAL da coluna enrolando as costelas em direção ao umbigo.', 'Retorne controlando até alongar o abdômen sem puxar com os braços.'],
      avoid: 'Apenas sentar para trás dobrando o quadril com as costas retas (trabalha só quadril, não abdômen).',
      breathing: 'Expire enrolando para baixo, inspire subindo.'
    },
    ex_abdominal_maquina: {
      pose: 'crunch',
      steps: ['Ajuste o assento alinhando o eixo ao centro do abdômen.', 'Enrole o tronco para frente contraindo forte o abdômen (sem puxar com os braços).', 'Retorne devagar resistindo à carga.'],
      avoid: 'Fazer força nos braços e pernas em vez do abdômen.',
      breathing: 'Expire flexionando, inspire retornando.'
    },
    ex_prancha_abdominal: {
      pose: 'plank',
      steps: ['Apoie antebraços e pontas dos pés mantendo corpo em linha reta.', 'Contraia abdômen e glúteos firmemente durante todo o tempo.', 'Mantenha olhar para o chão e pescoço neutro.'],
      avoid: 'Deixar o quadril subir demais ou afundar a lombar.',
      breathing: 'Respiração contínua e firme.'
    }
  };

  function inferFallbackPose(ex) {
    const muscle = (ex?.muscle || '').toLowerCase();
    const eq = (ex?.equipment || '').toLowerCase();
    const name = (ex?.name || '').toLowerCase();
    if (name.includes('flexão') || name.includes('supino')) return 'pushup';
    if (name.includes('prancha')) return 'plank';
    if (name.includes('agachamento')) return 'squat';
    if (name.includes('ponte') || name.includes('elevação pélvica')) return 'glute_bridge';
    if (name.includes('rosca') || muscle.includes('bíceps')) return 'bicep_curl';
    if (muscle.includes('tríceps')) return eq.includes('polia') ? 'tricep_pushdown' : 'chair_dip';
    if (muscle.includes('costas')) return eq.includes('peso do corpo') || eq.includes('móveis') ? 'floor_slide_pull' : 'seated_row';
    if (muscle.includes('ombros')) return 'lateral_raise';
    if (muscle.includes('quadríceps')) return 'squat';
    if (muscle.includes('posterior') || muscle.includes('glúteo')) return 'hinge';
    if (muscle.includes('panturrilha')) return 'calf_raise';
    if (muscle.includes('abdômen')) return 'crunch';
    return 'pushup';
  }

  function getExerciseGuide(exercise) {
    if (!exercise || typeof exercise !== 'object') {
      return {
        pose: 'pushup',
        template: POSE_TEMPLATES.pushup,
        steps: ['Execute o movimento com amplitude completa e controle nas duas fases.'],
        avoid: 'Evite usar impulso ou perder o alinhamento da coluna.',
        breathing: 'Inspire na fase excêntrica (descida) e expire na força (subida).',
        isFallback: true
      };
    }

    const exact = EXERCISE_GUIDES[exercise.id];
    if (exact) {
      const poseKey = POSE_TEMPLATES[exact.pose] ? exact.pose : 'pushup';
      return {
        ...exact,
        pose: poseKey,
        template: POSE_TEMPLATES[poseKey],
        isFallback: false
      };
    }

    const poseKey = inferFallbackPose(exercise);
    const steps = [];
    if (exercise.defaultNote) steps.push(exercise.defaultNote);
    steps.push('Mantenha a postura estável e execute o movimento com controle (2–3s na descida/volta).');
    steps.push('Use amplitude completa confortável sem compensar com outras articulações.');

    return {
      pose: poseKey,
      template: POSE_TEMPLATES[poseKey] || POSE_TEMPLATES.pushup,
      steps,
      avoid: exercise.safetyTip || 'Evite balanços e cargas acima do que permite boa técnica.',
      breathing: 'Respire de forma controlada: expire na fase de maior esforço.',
      isFallback: true
    };
  }

  if (root) {
    root.ExerciseGuides = {
      POSE_TEMPLATES,
      EXERCISE_GUIDES,
      renderPoseSvg,
      getExerciseGuide
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      POSE_TEMPLATES,
      EXERCISE_GUIDES,
      renderPoseSvg,
      getExerciseGuide
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
