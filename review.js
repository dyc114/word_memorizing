var ReviewPage = (function () {
  var container;
  var state = {
    phase: 'list',
    currentBatch: null,
    queue: [],
    currentIndex: 0,
    revealed: false,
    total: 0,
    rememberedSet: {},
  };

  function init() {
    container = document.getElementById('page-review');
  }

  function refresh() {
    if (state.phase !== 'reviewing') {
      render();
    }
  }

  function render() {
    if (state.phase === 'list') {
      renderBatchList();
    } else if (state.phase === 'reviewing') {
      renderReview();
    } else if (state.phase === 'done') {
      renderDone();
    }
  }

  function renderBatchList() {
    var batches = Store.getBatches();
    var today = Store.today();
    var reviewBatches = [];

    for (var i = 0; i < batches.length; i++) {
      var words = Store.getReviewWordsForBatch(batches[i]);
      if (words.length > 0) {
        reviewBatches.push({
          batch: batches[i],
          words: words,
        });
      }
    }

    if (reviewBatches.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<div class="emoji">😌</div>' +
        '<p>今日无复习，休息一下吧~</p>' +
        '</div>';
      return;
    }

    var cards = '';
    for (var i = 0; i < reviewBatches.length; i++) {
      var rb = reviewBatches[i];
      cards +=
        '<div class="glass-card batch-card">' +
        '<div class="batch-info">' +
        '<span class="batch-date">' + escapeHtml(rb.batch.date) + '</span>' +
        '<span class="batch-count">' + rb.words.length + ' 个单词</span>' +
        '</div>' +
        '<button class="btn-glass btn-success" data-batch-idx="' + i + '">开始复习</button>' +
        '</div>';
    }

    container.innerHTML =
      '<h2 style="margin-bottom:16px;font-size:18px;">📅 今日复习</h2>' +
      cards;

    var buttons = container.querySelectorAll('[data-batch-idx]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].onclick = (function (idx) {
        return function () {
          startReview(reviewBatches[idx]);
        };
      })(i);
    }
  }

  function startReview(reviewBatch) {
    state.phase = 'reviewing';
    state.currentBatch = reviewBatch.batch;
    state.queue = Store.shuffle(reviewBatch.words);
    state.currentIndex = 0;
    state.revealed = false;
    state.total = state.queue.length;
    state.rememberedSet = {};
    render();
  }

  function renderReview() {
    var word = state.queue[state.currentIndex];
    var rememberedCount = Object.keys(state.rememberedSet).length;
    var remaining = state.total - rememberedCount;

    var meaningDisplay = state.revealed ?
      '<div class="review-meaning-display visible">' + escapeHtml(word.meaning) + '</div>' :
      '<div class="review-meaning-display">点击卡片查看释义</div>';

    var buttons = state.revealed ?
      '<div class="btn-row">' +
      '<button class="btn-glass btn-success" id="btn-review-remember">✅ 记得</button>' +
      '<button class="btn-glass btn-danger" id="btn-review-forgot">❌ 忘记</button>' +
      '</div>' : '';

    container.innerHTML =
      '<div class="review-progress">剩余 ' + remaining + ' / ' + state.total + '</div>' +
      '<div class="progress-bar-container"><div class="progress-bar-fill" style="width:' + (rememberedCount / state.total * 100) + '%"></div></div>' +
      '<div class="glass-card word-card" id="review-card">' +
      '<div class="review-word-display">' + escapeHtml(word.word) + '</div>' +
      meaningDisplay +
      '</div>' +
      buttons;

    document.getElementById('review-card').onclick = function () {
      if (!state.revealed) {
        state.revealed = true;
        renderReview();
      }
    };

    if (state.revealed) {
      document.getElementById('btn-review-remember').onclick = function () {
        if (!state.rememberedSet[word.id]) {
          Store.markReviewRemembered(word.id);
          state.rememberedSet[word.id] = true;
        }
        state.currentIndex++;
        state.revealed = false;
        if (state.currentIndex >= state.queue.length) {
          state.phase = 'done';
          render();
        } else {
          render();
        }
      };

      document.getElementById('btn-review-forgot').onclick = function () {
        state.queue.push(word);
        state.currentIndex++;
        state.revealed = false;
        render();
      };
    }
  }

  function renderDone() {
    container.innerHTML =
      '<div class="completion-screen">' +
      '<div class="emoji">✅</div>' +
      '<h2>本批次复习完成！</h2>' +
      '<p>共复习 ' + state.total + ' 个单词</p>' +
      '<div class="btn-row" style="margin-top:24px;">' +
      '<button class="btn-glass" id="btn-back-list">返回批次列表</button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-back-list').onclick = function () {
      state.phase = 'list';
      render();
    };
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return {
    init: init,
    refresh: refresh,
    render: render,
  };
})();
