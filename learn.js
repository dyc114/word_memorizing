var LearnPage = (function () {
  var container;
  var state = {
    words: [],
    rounds: [],
    currentRound: 0,
    phase: 'idle',
    currentWordIndex: 0,
    currentStep: 0,
    errorPool: [],
    selfCheckIndex: 0,
    selfCheckRevealed: false,
  };

  var STEP_HINTS = [
    '请读一遍单词',
    '请读一遍单词和释义',
    '请再读一遍单词和释义',
    '请回忆并读出单词',
  ];

  function init() {
    container = document.getElementById('page-learn');
  }

  function reset() {
    state = {
      words: [],
      rounds: [],
      currentRound: 0,
      phase: 'idle',
      currentWordIndex: 0,
      currentStep: 0,
      errorPool: [],
      selfCheckIndex: 0,
      selfCheckRevealed: false,
    };
    render();
  }

  function render() {
    if (state.phase === 'idle') {
      renderIdle();
    } else if (state.phase === 'learning') {
      renderLearning();
    } else if (state.phase === 'selfcheck') {
      renderSelfCheck();
    } else if (state.phase === 'roundTransition') {
      renderRoundTransition();
    } else if (state.phase === 'remedialPrompt') {
      renderRemedialPrompt();
    } else if (state.phase === 'complete') {
      renderComplete();
    }
  }

  function renderIdle() {
    var bank = Store.getWordBank();
    if (bank.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<div class="emoji">📚</div>' +
        '<p>词库为空，请先导入词库</p>' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<div class="empty-state">' +
      '<div class="emoji">📖</div>' +
      '<p>词库共 ' + bank.length + ' 个单词</p>' +
      '<p style="margin-top:8px;">点击下方按钮开始学习</p>' +
      '<div class="btn-row" style="margin-top:24px;">' +
      '<button class="btn-glass btn-success" id="btn-start-learn">开始学习</button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-start-learn').onclick = startLearning;
  }

  function startLearning() {
    var words = Store.getWordsForLearning();
    if (words.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<div class="emoji">🎉</div>' +
        '<p>所有单词都已掌握！</p>' +
        '</div>';
      return;
    }

    state.words = words;
    state.rounds = buildRounds(words);
    state.currentRound = 0;
    state.errorPool = [];
    state.phase = 'learning';
    state.currentWordIndex = 0;
    state.currentStep = 0;
    state._normalRoundCount = state.rounds.length;
    state._answerRevealed = false;
    render();
  }

  function buildRounds(words) {
    var rounds = [];
    var i = 0;
    while (i < words.length) {
      var roundWords = words.slice(i, i + 5);
      rounds.push(roundWords);
      i += 5;
    }
    return rounds;
  }

  function renderLearning() {
    var round = state.rounds[state.currentRound];
    var word = round[state.currentWordIndex];
    var step = state.currentStep;
    var totalRounds = state.rounds.length;
    var isRemedial = state.currentRound >= (state._normalRoundCount || totalRounds);

    var roundLabel = isRemedial ?
      '巩固轮' :
      '第 ' + (state.currentRound + 1) + ' / ' + totalRounds + ' 轮';

    var wordProgress = (state.currentWordIndex + 1) + ' / ' + round.length;

    var cardContent = '';
    if (step === 0) {
      cardContent =
        '<div class="word">' + escapeHtml(word.word) + '</div>' +
        (word.phonetic ? '<div class="phonetic">' + escapeHtml(word.phonetic) + '</div>' : '');
    } else if (step === 1) {
      cardContent =
        '<div class="word">' + escapeHtml(word.word) + '</div>' +
        '<div class="meaning">' + escapeHtml(word.meaning) + '</div>';
    } else if (step === 2) {
      cardContent =
        '<div class="word">' + escapeHtml(word.word) + '</div>' +
        '<div class="meaning">' + escapeHtml(word.meaning) + '</div>';
    } else if (step === 3) {
      cardContent =
        '<div class="meaning" style="font-size:24px;">' + escapeHtml(word.meaning) + '</div>' +
        '<div style="font-size:13px;color:#999;margin-top:8px;">点击卡片查看答案</div>';
    }

    var showAnswer = '';
    if (step === 3 && state._answerRevealed) {
      showAnswer =
        '<div class="word" style="margin-top:12px;animation:fadeIn 0.3s ease;">' + escapeHtml(word.word) + '</div>' +
        (word.phonetic ? '<div class="phonetic">' + escapeHtml(word.phonetic) + '</div>' : '');
    }

    var stepClass = step === 2 ? ' step-repeat' : '';

    container.innerHTML =
      '<div class="round-indicator">' + roundLabel + ' · 单词 ' + wordProgress + '</div>' +
      '<div class="progress-bar-container"><div class="progress-bar-fill" style="width:' + ((state.currentWordIndex) / round.length * 100) + '%"></div></div>' +
      '<div class="hint-bar">' + STEP_HINTS[step] + '</div>' +
      '<div class="glass-card word-card' + stepClass + '" id="learn-card">' +
      cardContent +
      showAnswer +
      '</div>';

    document.getElementById('learn-card').onclick = function () {
      onCardClick();
    };
  }

  function onCardClick() {
    var step = state.currentStep;

    if (step === 3 && !state._answerRevealed) {
      state._answerRevealed = true;
      renderLearning();
      return;
    }

    state._answerRevealed = false;
    state.currentStep++;

    if (state.currentStep >= 4) {
      state.currentStep = 0;
      state.currentWordIndex++;

      var round = state.rounds[state.currentRound];
      if (state.currentWordIndex >= round.length) {
        state.phase = 'selfcheck';
        state.selfCheckIndex = 0;
        state.selfCheckRevealed = false;
        render();
        return;
      }
    }

    render();
  }

  function renderSelfCheck() {
    var round = state.rounds[state.currentRound];
    var remaining = round.length - state.selfCheckIndex;
    var word = round[state.selfCheckIndex];

    var meaningDisplay = state.selfCheckRevealed ?
      '<div class="self-check-meaning visible">' + escapeHtml(word.meaning) + '</div>' :
      '<div class="self-check-meaning">点击卡片查看释义</div>';

    var buttons = state.selfCheckRevealed ?
      '<div class="btn-row">' +
      '<button class="btn-glass btn-success" id="btn-remember">✅ 记得</button>' +
      '<button class="btn-glass btn-danger" id="btn-forgot">❌ 忘记</button>' +
      '</div>' : '';

    container.innerHTML =
      '<div class="hint-bar">自检阶段</div>' +
      '<div class="self-check-remaining">剩余 ' + remaining + ' / ' + round.length + ' 个单词</div>' +
      '<div class="glass-card word-card" id="selfcheck-card">' +
      '<div class="self-check-word">' + escapeHtml(word.word) + '</div>' +
      meaningDisplay +
      '</div>' +
      buttons;

    document.getElementById('selfcheck-card').onclick = function () {
      if (!state.selfCheckRevealed) {
        state.selfCheckRevealed = true;
        renderSelfCheck();
      }
    };

    if (state.selfCheckRevealed) {
      document.getElementById('btn-remember').onclick = function () {
        state.selfCheckIndex++;
        state.selfCheckRevealed = false;
        checkSelfCheckDone();
      };
      document.getElementById('btn-forgot').onclick = function () {
        state.errorPool.push(word);
        state.selfCheckIndex++;
        state.selfCheckRevealed = false;
        checkSelfCheckDone();
      };
    }
  }

  function checkSelfCheckDone() {
    var round = state.rounds[state.currentRound];
    if (state.selfCheckIndex >= round.length) {
      state.currentRound++;

      if (state.currentRound < state.rounds.length) {
        state.phase = 'roundTransition';
        render();
      } else {
        if (state.errorPool.length > 0) {
          state.phase = 'remedialPrompt';
          render();
        } else {
          finishLearning();
        }
      }
    } else {
      renderSelfCheck();
    }
  }

  function renderRoundTransition() {
    var isRemedial = state.currentRound >= (state._normalRoundCount || state.rounds.length);
    var label = isRemedial ?
      '巩固轮 ' + (state.currentRound - state._normalRoundCount) :
      '第 ' + state.currentRound + ' 轮';

    container.innerHTML =
      '<div class="completion-screen">' +
      '<div class="emoji">✨</div>' +
      '<h2>' + label + ' 完成</h2>' +
      '<p>准备进入下一轮</p>' +
      '<div class="btn-row" style="margin-top:24px;">' +
      '<button class="btn-glass btn-success" id="btn-next-round">继续</button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-next-round').onclick = function () {
      state.phase = 'learning';
      state.currentWordIndex = 0;
      state.currentStep = 0;
      state._answerRevealed = false;
      render();
    };
  }

  function renderRemedialPrompt() {
    container.innerHTML =
      '<div class="completion-screen">' +
      '<div class="emoji">💪</div>' +
      '<h2>还有 ' + state.errorPool.length + ' 个单词未牢固</h2>' +
      '<p>进入巩固轮继续练习</p>' +
      '<div class="btn-row" style="margin-top:24px;">' +
      '<button class="btn-glass btn-success" id="btn-remedial">进入巩固轮</button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-remedial').onclick = function () {
      var remedialRounds = buildRounds(state.errorPool);
      state.errorPool = [];
      state.rounds = state.rounds.concat(remedialRounds);
      state.phase = 'learning';
      state.currentWordIndex = 0;
      state.currentStep = 0;
      state._answerRevealed = false;
      render();
    };
  }

  function finishLearning() {
    var wordIds = state.words.map(function (w) { return w.id; });
    Store.createBatch(wordIds);
    Store.initReviewRecords(wordIds);

    state.phase = 'complete';
    render();
  }

  function renderComplete() {
    container.innerHTML =
      '<div class="completion-screen">' +
      '<div class="emoji">🎉</div>' +
      '<h2>学习完成！</h2>' +
      '<p>本轮学习了 ' + state.words.length + ' 个单词</p>' +
      '<p style="font-size:13px;color:#999;margin-top:8px;">复习记录已保存，明天记得来复习哦</p>' +
      '<div class="btn-row" style="margin-top:24px;">' +
      '<button class="btn-glass" id="btn-learn-again">再学一组</button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-learn-again').onclick = function () {
      reset();
    };
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return {
    init: init,
    reset: reset,
    render: render,
  };
})();
