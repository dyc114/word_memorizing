var Store = (function () {
  var KEYS = {
    wordBank: 'wm_wordBank',
    batches: 'wm_batches',
    reviewRecords: 'wm_reviewRecords',
  };

  var INTERVALS = [1, 2, 4, 7, 15, 30];

  function _get(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function _set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getWordBank() {
    return _get(KEYS.wordBank) || [];
  }

  function setWordBank(bank) {
    _set(KEYS.wordBank, bank);
  }

  function getBatches() {
    return _get(KEYS.batches) || [];
  }

  function setBatches(batches) {
    _set(KEYS.batches, batches);
  }

  function getReviewRecords() {
    return _get(KEYS.reviewRecords) || {};
  }

  function setReviewRecords(records) {
    _set(KEYS.reviewRecords, records);
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDays(dateStr, days) {
    var d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  function getWordById(id) {
    var bank = getWordBank();
    for (var i = 0; i < bank.length; i++) {
      if (bank[i].id === id) return bank[i];
    }
    return null;
  }

  function getWordsForLearning() {
    var bank = getWordBank();
    var records = getReviewRecords();
    var candidates = [];

    for (var i = 0; i < bank.length; i++) {
      var w = bank[i];
      var rec = records[w.id];
      if (!rec) {
        candidates.push({ word: w, priority: 0 });
      } else if (rec.level < 6) {
        candidates.push({ word: w, priority: rec.level });
      }
    }

    candidates.sort(function (a, b) { return a.priority - b.priority; });

    var count = Math.min(30, candidates.length);
    var selected = candidates.slice(0, count);

    for (var i = selected.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = selected[i];
      selected[i] = selected[j];
      selected[j] = temp;
    }

    return selected.map(function (c) { return c.word; });
  }

  function createBatch(wordIds) {
    var batches = getBatches();
    var batch = {
      id: Date.now(),
      date: today(),
      wordIds: wordIds,
    };
    batches.push(batch);
    setBatches(batches);
    return batch;
  }

  function initReviewRecords(wordIds) {
    var records = getReviewRecords();
    var d = today();
    for (var i = 0; i < wordIds.length; i++) {
      var id = wordIds[i];
      if (!records[id]) {
        records[id] = {
          level: 1,
          nextReview: addDays(d, 1),
          lastReview: d,
        };
      }
    }
    setReviewRecords(records);
  }

  function getReviewWordsForBatch(batch) {
    var records = getReviewRecords();
    var d = today();
    var result = [];
    for (var i = 0; i < batch.wordIds.length; i++) {
      var id = batch.wordIds[i];
      var rec = records[id];
      if (rec && rec.nextReview <= d) {
        var w = getWordById(id);
        if (w) result.push(w);
      }
    }
    return result;
  }

  function markReviewRemembered(wordId) {
    var records = getReviewRecords();
    var rec = records[wordId];
    if (!rec) return;
    var d = today();
    rec.level = Math.min(rec.level + 1, 6);
    var interval = INTERVALS[rec.level - 1] || 30;
    rec.nextReview = addDays(d, interval);
    rec.lastReview = d;
    records[wordId] = rec;
    setReviewRecords(records);
  }

  function getAllLearnedWords() {
    var batches = getBatches();
    var seen = {};
    var result = [];
    for (var i = 0; i < batches.length; i++) {
      var ids = batches[i].wordIds;
      for (var j = 0; j < ids.length; j++) {
        if (!seen[ids[j]]) {
          seen[ids[j]] = true;
          var w = getWordById(ids[j]);
          if (w) result.push(w);
        }
      }
    }
    return result;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  return {
    getWordBank: getWordBank,
    setWordBank: setWordBank,
    getBatches: getBatches,
    setBatches: setBatches,
    getReviewRecords: getReviewRecords,
    setReviewRecords: setReviewRecords,
    today: today,
    addDays: addDays,
    generateId: generateId,
    getWordById: getWordById,
    getWordsForLearning: getWordsForLearning,
    createBatch: createBatch,
    initReviewRecords: initReviewRecords,
    getReviewWordsForBatch: getReviewWordsForBatch,
    markReviewRemembered: markReviewRemembered,
    getAllLearnedWords: getAllLearnedWords,
    shuffle: shuffle,
    INTERVALS: INTERVALS,
  };
})();
