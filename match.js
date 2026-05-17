var MatchPage = (function () {
  var container;
  var state = {
    cells: [],
    selected: null,
    matched: 0,
    total: 0,
    locked: false,
  };

  function init() {
    container = document.getElementById('page-match');
  }

  function refresh() {
    render();
  }

  function render() {
    var learned = Store.getAllLearnedWords();
    if (learned.length < 2) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<div class="emoji">🎮</div>' +
        '<p>至少需要学习 2 个单词才能玩连连看</p>' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<div class="match-stats">剩余 <span id="match-remaining">0</span> 对</div>' +
      '<div class="match-grid" id="match-grid"></div>' +
      '<div class="btn-row" style="margin-top:20px;">' +
      '<button class="btn-glass" id="btn-new-game">🔄 再来一局</button>' +
      '</div>';

    document.getElementById('btn-new-game').onclick = function () {
      startGame();
    };

    startGame();
  }

  function startGame() {
    var learned = Store.getAllLearnedWords();
    var count = Math.min(15, learned.length);
    var selected = Store.shuffle(learned).slice(0, count);

    var cells = [];
    for (var i = 0; i < selected.length; i++) {
      cells.push({
        id: 'en_' + i,
        pairId: i,
        type: 'en',
        text: selected[i].word,
        matched: false,
      });
      cells.push({
        id: 'cn_' + i,
        pairId: i,
        type: 'cn',
        text: selected[i].meaning,
        matched: false,
      });
    }

    state.cells = Store.shuffle(cells);
    state.selected = null;
    state.matched = 0;
    state.total = count;
    state.locked = false;

    renderGrid();
  }

  function renderGrid() {
    var grid = document.getElementById('match-grid');
    var remaining = document.getElementById('match-remaining');
    if (!grid) return;

    remaining.textContent = state.total - state.matched;

    grid.innerHTML = '';
    for (var i = 0; i < state.cells.length; i++) {
      var cell = state.cells[i];
      var div = document.createElement('div');
      div.className = 'glass-card match-cell';
      if (cell.matched) {
        div.classList.add('matched');
      }
      div.textContent = cell.text;
      div.dataset.index = i;
      div.onclick = onCellClick;
      grid.appendChild(div);
    }
  }

  function onCellClick(e) {
    if (state.locked) return;
    var idx = parseInt(e.currentTarget.dataset.index);
    var cell = state.cells[idx];
    if (cell.matched) return;

    if (state.selected === null) {
      state.selected = idx;
      e.currentTarget.classList.add('selected');
    } else {
      var firstIdx = state.selected;
      var firstCell = state.cells[firstIdx];
      var secondCell = cell;

      var firstEl = container.querySelectorAll('.match-cell')[firstIdx];
      var secondEl = e.currentTarget;

      if (firstIdx === idx) {
        firstEl.classList.remove('selected');
        state.selected = null;
        return;
      }

      if (firstCell.type === secondCell.type) {
        state.locked = true;
        secondEl.classList.add('selected');
        setTimeout(function () {
          firstEl.classList.remove('selected');
          secondEl.classList.remove('selected');
          firstEl.classList.add('wrong');
          secondEl.classList.add('wrong');
          setTimeout(function () {
            firstEl.classList.remove('wrong');
            secondEl.classList.remove('wrong');
            state.locked = false;
          }, 300);
        }, 100);
        state.selected = null;
        return;
      }

      if (firstCell.pairId === secondCell.pairId) {
        state.locked = true;
        secondEl.classList.add('selected');
        setTimeout(function () {
          firstEl.classList.add('correct');
          secondEl.classList.add('correct');
          setTimeout(function () {
            firstEl.classList.remove('selected', 'correct');
            secondEl.classList.remove('selected', 'correct');
            firstEl.classList.add('correct-fade');
            secondEl.classList.add('correct-fade');
            firstCell.matched = true;
            secondCell.matched = true;
            state.matched++;
            state.locked = false;

            if (state.matched >= state.total) {
              setTimeout(function () {
                showVictory();
              }, 500);
            } else {
              var rem = document.getElementById('match-remaining');
              if (rem) rem.textContent = state.total - state.matched;
            }
          }, 400);
        }, 100);
      } else {
        state.locked = true;
        secondEl.classList.add('selected');
        setTimeout(function () {
          firstEl.classList.remove('selected');
          secondEl.classList.remove('selected');
          firstEl.classList.add('wrong');
          secondEl.classList.add('wrong');
          setTimeout(function () {
            firstEl.classList.remove('wrong');
            secondEl.classList.remove('wrong');
            state.locked = false;
          }, 300);
        }, 100);
      }

      state.selected = null;
    }
  }

  function showVictory() {
    container.innerHTML =
      '<div class="completion-screen" style="animation:bounceIn 0.5s ease;">' +
      '<div class="emoji">🎉</div>' +
      '<h2>' + state.total + ' 对全部消除！</h2>' +
      '<p>太棒了！</p>' +
      '<div class="btn-row" style="margin-top:24px;">' +
      '<button class="btn-glass btn-success" id="btn-play-again">🔄 再来一局</button>' +
      '</div>' +
      '</div>';

    document.getElementById('btn-play-again').onclick = function () {
      render();
    };
  }

  return {
    init: init,
    refresh: refresh,
    render: render,
  };
})();
