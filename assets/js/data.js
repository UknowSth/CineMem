// Plain deferred scripts also work when opening index.html directly.
const CineMem = (() => {
  const chunkSeconds = 0.75;
  function film(file, title, shotSeg, category, prompt, usesSeconds = false) {
    let duration = 0;
    const shots = shotSeg.map(length => {
      const seconds = usesSeconds ? length : length * chunkSeconds;
      const start = duration;
      duration += seconds;
      return {start, seconds};
    });
    const categories = [category];
    if (duration >= 30) categories.push('extended');
    return {
      src: './static/video/' + file + '_compressed_.mp4',
      poster: './assets/stills/' + file + '.webp',
      title, shotSeg, usesSeconds, categories, prompt, shots, duration
    };
  }

  const films = [
    film('cafe', 'Cafe Table Conversation', [5.8125, 7.5, 9, 9], 'dialogue',
      'A man in a vest and a woman in a blue blouse talk across a small table in a warmly lit cafe.', true),
    film('Quiet_Room_Observation', 'Quiet Room Observation', [4.3125, 3, 3.75, 4.5], 'portrait',
      'An older man sits alone in a quiet sitting room and looks toward a table by the window; the sequence moves from his face to the table and a vintage radio, then returns to his calm expression.', true),
    film('candle', 'Candlelit Table Conversation', [4.3125, 11.25, 5.25, 5.25, 5.25], 'dialogue',
      'A young woman and a boy in a suit talk across a candlelit table with a slice of cake.', true),
    film('room', 'Living Room Observation', [11, 7, 3, 7, 7, 7], 'portrait',
      'A young man sits in a quiet living room as the sequence moves between his expression, the furnishings, and a wallet and keys on the coffee table.'),
    film('Porch_Evening_Conversation', 'Farmhouse Evening Conversation', [4, 5, 3, 4, 5], 'dialogue',
      'A woman and a man converse on a farmhouse at golden hour through two-shots and closer reactions.'),
    film('lake', 'Mountain Lake Study', [5.8125, 4.5, 5.25, 5.25, 5.25, 5.25], 'scene',
      'A tranquil mountain lake is observed through wide views of forested slopes, reflections, and lakeside houses.', true),
    film('athlete', 'Kitchen Counter Conversation', [5.0625, 7.5, 9, 9.75], 'dialogue',
      'A man in a red cap and a woman in a red blazer talk across a kitchen island through two-shots and closer reactions.', true),
    film('Eternal_Code', 'A Phone Call', [7, 4, 10], 'dialogue',
      'A man checks a phone in an industrial space while another man appears on a phone in an office.'),
    film('Riverside', 'Riverside Conversation', [4.3125, 6, 6.75, 6.75, 7.5], 'dialogue',
      'Two women converse beside a river in bright daylight through two-shots and reverse angles.', true),
    film('Harbor_Map_Discussion', 'Harbor Discussion', [6, 7, 8], 'dialogue',
      'Two people discuss a harbor overlook, covered from wide and reverse angles.'),
    film('Mechanical_Clock_Study', 'Mechanical Clock Study', [7, 7, 7], 'scene',
      'An opened brass mechanical clock rests on a dark workbench, observed through wide and detailed views.'),
    film('Big_Eden', 'Hospital Room Conversation', [6, 9, 3, 3], 'dialogue',
      'A worried visitor talks with a fragile patient in a quiet hospital room, alternating between bedside close-ups.'),
    film('Photographer_Loading_Camera', 'Photographer Loading Camera', [6, 4, 5, 6], 'portrait',
      'A photographer loads film into a vintage camera beside a tripod at a rocky coastal overlook.'),
    film('Snowy_Cabin_Exterior', 'Snowy Cabin Exterior', [5, 6, 4, 6], 'scene',
      'A snowy cabin is shown before cutting to a distant volcano, returning to the same cabin from the same viewpoint, and finally shifting to a nearby stream.'),
    film('Hotel_Lobby_Interview', 'Hotel Lobby Interview', [5, 4, 4, 4, 4], 'dialogue',
      'A woman and a man converse in a warmly lit hotel lobby through two-shots, reactions, and reverse angles.'),
    film('Horse_In_Stable', 'Horse In Stable', [4, 5, 3, 4, 5], 'scene',
      'A chestnut horse stands near a stable opening.'),
    film('Sculptor_Refining_Bust', 'Sculptor Refining Bust', [6, 5, 5, 5], 'portrait',
      'A sculptor refines the face of a clay bust with a small tool in a studio filled with plaster casts.'),
    film('Countryside_Fence_Talk', 'Countryside Fence Talk', [7, 6, 8], 'dialogue',
      'A woman and a man converse beside a wooden fence and grassy field through two-shots, reactions, and reverses.'),
    film('Vintage_Camera_Table_Study', 'Vintage Camera Table Study', [5, 5, 5, 6], 'scene',
      'A vintage camera, leather strap, and brass key are arranged on a wooden table for a quiet object study.'),
    film('Garden_Gate_Conversation', 'Garden Gate Conversation', [6, 4, 5, 6], 'dialogue',
      'A woman and a man converse beside a flower-filled cottage garden gate through two-shots and reverse angles.'),
    film('Carpenter_Measuring_Board', 'Carpenter Measuring Board', [8, 6, 7], 'portrait',
      'A carpenter measures and marks a pale wooden board in a woodworking garage from several angles.'),
    film('Night_Night', 'Staircase Exchange', [1, 11, 9], 'dialogue',
      'A man in a blue jacket and a woman with long curly hair are talking beside a staircase.'),
    film('Lantern_Camping_Table', 'Lantern Camping Table', [6, 4, 5, 6], 'scene',
      'A glowing camping lantern shares a wooden table with a folded map and enamel mug in an object-focused sequence.'),
    film('Clarinet_Rehearsal', 'Instrument Rehearsal', [7, 7, 7], 'portrait',
      'A musician practices instrument beside a music stand in a small rehearsal studio, shown from various distances.')
  ];

  const cases = [
    ['Vinyl Record Store', 'A woman in a black leather jacket with curly hair and a man wearing a pullover and glasses are having a conversation in a vinyl record store. The store is filled with album boxes.'],
    ['Community Garden', 'A woman in a green jacket, a man in a grey vest with a hat, and a woman with short blonde hair wearing a blue raincoat are having a small-scale interaction in the community garden.'],
    ['Coastal Wooden Dock', 'A brunette woman with dark blue windbreaker and a white scarf, and a man with short blond hair, are chatting beside the wooden dock on the coast under the overcast sky.'],
    ['Tabletop Railway', 'The video observes a small tabletop railway with a red locomotive beside a miniature station through wide views, closer details, and alternate camera angles.']
  ].map(([title, prompt], i) => ({id: i + 1, title, prompt, shots: 5}));

  const methods = [
    ['Ours', 'CineMem · 1.3B', 'ours'],
    ['ShotStream', 'Causal · 1.3B', 'causal'],
    ['LongLive2', 'Causal · 5B', 'causal'],
    ['MultiShotMaster', 'Bidirectional · 1.3B', 'bidirectional'],
    ['HoloCine', 'Bidirectional · 14B', 'bidirectional'],
    ['Infinity-RoPE', 'Multi-Prompt · 1.3B', 'prompt'],
    ['Self-Forcing', 'Multi-Prompt · 1.3B', 'prompt'],
    ['MemFlow', 'Multi-Prompt · 1.3B', 'prompt']
  ].map(([name, badge, type]) => ({name, badge, type, file: name + '_compressed_.mp4'}));

  const figures = [
    ['Framework Overview', [['./static/teaser/Main.png', 'Shared frame retrieval versus CineMem’s independent attention retrieval']],
      'Overview of CineMem: replacing coarse frame-level shared retrieval with an online-clustered KV cache and query- & head-wise retrieval expands the effective attention receptive field (12/12 vs. 2/3) under the same token budget.'],
    ['Full Architecture & Training', [['./static/figures/method.png', 'Causal adaptation, cache organization and training flow']],
      'Complete pipeline: bidirectional-to-autoregressive adaptation with context resampling (left), online-clustered KV cache with split/merge and query-level retrieval (center), and training/inference flow (right).'],
    ['Intrinsic Attention Patterns', [['./static/figures/memory.png', 'Cross-frame clustering and first-frame affinity'], ['./static/figures/heat.png', 'Memory coverage across query-head pairs']],
      'Intrinsic memory-access patterns under full-memory attention: (left) historical tokens exhibit cross-frame semantic clustering and first-frame affinity; (right) query-head pairs display heterogeneous memory preferences whose union approaches 100% memory coverage.'],
    ['Multi-Entity Case Study', [['./static/figures/case_study.jpg', 'Subject and background clusters in blocks 0, 10 and 20']],
      'Multi-entity visualization across transformer blocks: Block 0 focuses on first-frame affinity while middle/late blocks (Block 10, 20) emerge clear subject-vs-background semantic clusters aligned with attention retrieval.'],
    ['Efficiency & Pareto Trade-Off', [['./static/figures/tradeoff.png', 'Retrieval quality and computational cost across memory budgets']], '']
  ].map(([title, images, caption]) => ({title, images, caption}));

  // Preserve the printed precision, including trailing zeros.
  const rows = list => list.map(([name, values]) => [name, ...values.split(' ')]);
  const main = {
    title: '15s Multi-Shot (Main Table)',
    columns: ['Method','Type','Params','Trans. Ctrl ↑','T-V Sim ↑','Aes. ↑','Subj. Cons ↑','Bg. Cons ↑','Inter-Sim','PCP','PTA ↑','PTCS ↑','All-Pair Avg ↑','Revisit Avg ↑'],
    rows: [
      ['LongLive2','Causal Multi-Shot','5B','0.3856 0.2118 0.5571 0.9496 0.9454 0.9420 0.9808 0.3764 0.3905 0.5674 0.6568'],
      ['ShotStream','Causal Multi-Shot','1.3B','0.9080 0.2207 0.5776 0.9571 0.9616 0.7409 0.9501 0.6756 0.6917 0.7525 0.7712'],
      ['Infinity-RoPE','Causal Multi-Prompt','1.3B','0.0124 0.2178 0.5747 0.9159 0.9167 0.9396 0.9801 0.3619 0.3881 0.4730 0.4665'],
      ['Self-Forcing','Causal Multi-Prompt','1.3B','0.1866 0.2208 0.5732 0.9183 0.9152 0.9021 0.9609 0.2779 0.2964 0.4921 0.4968'],
      ['MemFlow','Causal Multi-Prompt','1.3B','0.0440 0.2163 0.5799 0.9456 0.9374 0.9545 0.9807 0.2143 0.2254 0.4869 0.4868'],
      ['MultiShotMaster','Bidirectional','1.3B','0.9797 0.2292 0.5701 0.9413 0.9398 0.6626 0.9031 0.7956 0.7984 0.5560 0.7722'],
      ['HoloCine','Bidirectional','14B','0.9671 0.2315 0.5473 0.9294 0.9360 0.7214 0.9250 0.7309 0.7385 0.5759 0.7949'],
      ['CineMem (Ours)','Causal Multi-Shot','1.3B','0.9960 0.2336 0.5779 0.9716 0.9630 0.7598 0.9270 0.8004 0.8242 0.7797 0.9054']
    ].map(([name, type, params, values]) => [name, type, params, ...values.split(' ')])
  };
  const long = {
    title: '30s Long-Horizon',
    columns: ['Method','Trans. Ctrl ↑','T-V Sim ↑','Aes. ↑','Intra Subj. ↑','Intra Bg. ↑','PTCS ↑','All-Pair Avg ↑','Revisit Avg ↑'],
    rows: rows([
      ['LongLive2','0.6213 0.2003 0.4981 0.8936 0.8999 0.3871 0.5809 0.6341'],
      ['ShotStream','0.9034 0.2093 0.5717 0.9605 0.9589 0.6203 0.7317 0.7329'],
      ['Infinity-RoPE','0.0221 0.2182 0.5602 0.8236 0.8525 0.3099 0.4469 0.4447'],
      ['Self-Forcing','0.0774 0.2160 0.5643 0.8348 0.8453 0.1537 0.4517 0.4575'],
      ['MemFlow','0.0632 0.2218 0.5623 0.8970 0.8857 0.1705 0.4662 0.4661'],
      ['CineMem (Ours)','0.9927 0.2240 0.5653 0.9617 0.9564 0.7480 0.7579 0.8104']
    ])
  };
  const study = {
    title: 'Human User Study (80 Prompts)',
    columns: ['Method','Overall Quality','Intra-shot','Transition Coherence','Revisit Capability'],
    rows: rows([
      ['CineMem (Ours)','4.12±0.32 4.15±0.37 4.55±0.50 4.43±0.50'],
      ['MultiShotMaster','3.90±0.65 3.82±0.50 4.01±0.63 4.05±0.40'],
      ['HoloCine','3.22±0.88 3.60±0.79 3.92±0.89 3.62±0.49'],
      ['LongLive2','3.48±0.55 3.67±0.50 2.87±0.60 3.13±0.57'],
      ['ShotStream','3.25±0.44 3.45±0.52 3.43±0.50 2.53±0.56'],
      ['MemFlow','2.93±0.51 3.27±0.45 1.27±0.45 1.15±0.36'],
      ['Infinity-RoPE','2.52±0.65 3.70±0.46 1.25±0.44 1.27±0.45'],
      ['Self-Forcing','2.05±0.48 2.90±0.36 1.40±0.49 1.37±0.49']
    ])
  };
  const ablation = {
    title: 'Ablation Study',
    columns: ['Method','Trans. Ctrl ↑','Intra ↑','PTCS ↑','All-Pair Avg ↑','Revisit Avg ↑'],
    groups: [
      ['Context Resampling', rows([
        ['Teacher Forcing','0.9789 0.9615 0.7120 0.7305 0.8055'],
        ['Resampled Context','0.9983 0.9640 0.7922 0.7428 0.8539']
      ])],
      ['Fine-Tuning with Retrieval', rows([
        ['w/o Fine-Tuning (Plug-in)','0.9953 0.9654 0.8007 0.7738 0.8900'],
        ['w/ Fine-Tuning (Full CineMem)','0.9960 0.9673 0.8242 0.7797 0.9054']
      ])],
      ['Retrieval Strategy (Plug-in, No Extra Training)', rows([
        ['Full-memory (Upper bound)','0.9983 0.9640 0.7922 0.7428 0.8539'],
        ['Frame + Shared (CausalCine)','0.9949 0.9643 0.7280 0.7438 0.8544'],
        ['Frame + QH-wise','0.9946 0.9645 0.7525 0.7558 0.8625'],
        ['Cluster + Shared','0.9950 0.9626 0.7442 0.7459 0.8601'],
        ['OmniMem (reproduced)','0.7481 0.9605 0.6931 0.7376 0.7745'],
        ['Cluster + Q-Share + H-wise','0.9948 0.9641 0.7484 0.7647 0.8631'],
        ['Cluster + QH-wise (CineMem Plug-in)','0.9953 0.9654 0.8007 0.7738 0.8900']
      ])]
    ]
  };
  const efficiency = {
    title: 'Efficiency & Pareto Trade-Off',
    columns: ['Method','Retrieval (TFLOPs)','Attention (TFLOPs)','Total (TFLOPs)'],
    rows: [
      ['Full History','0','932.56','932.56'],
      ['Frame Retrieval (K = 20)','0.0453','649.97','650.02'],
      ['CineMem Cluster Retrieval (K = 28, S = 1024)','15.018','623.80','638.82']
    ]
  };
  const bibtex = `@misc{wu2026cinememattentionalignedfinegrainedmemory,
      title={CineMem: Attention-Aligned Fine-grained Memory Retrieval for Multi-Shot Long Video Generation},
      author={Xiaoxue Wu and Xinyu Gao and Fang Yu and Yu Qiao and Xinyuan Chen},
      year={2026},
      eprint={2610.17926},
      archivePrefix={arXiv},
      primaryClass={cs.CV},
      url={https://arxiv.org/abs/2610.17926},
}`;
  return {films, cases, methods, figures, tables: [main, long, study, ablation, efficiency], bibtex};
})();
