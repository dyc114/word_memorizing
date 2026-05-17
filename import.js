var ImportModule = (function () {
  function parseJSON(text) {
    var data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error('JSON 必须是数组格式');
    return data.map(function (item) {
      if (!item.word || !item.meaning) throw new Error('每条记录必须包含 word 和 meaning 字段');
      return {
        word: String(item.word).trim(),
        meaning: String(item.meaning).trim(),
        phonetic: item.phonetic ? String(item.phonetic).trim() : '',
      };
    });
  }

  function parseCSV(text) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length < 2) throw new Error('CSV 至少需要表头和一行数据');

    var header = lines[0].split(',').map(function (h) { return h.trim().toLowerCase(); });
    var wordIdx = header.indexOf('word');
    var meaningIdx = header.indexOf('meaning');
    var phoneticIdx = header.indexOf('phonetic');

    if (wordIdx === -1 || meaningIdx === -1) throw new Error('CSV 表头必须包含 word 和 meaning 列');

    var result = [];
    for (var i = 1; i < lines.length; i++) {
      var cols = lines[i].split(',').map(function (c) { return c.trim(); });
      if (!cols[wordIdx] || !cols[meaningIdx]) continue;
      result.push({
        word: cols[wordIdx],
        meaning: cols[meaningIdx],
        phonetic: phoneticIdx !== -1 && cols[phoneticIdx] ? cols[phoneticIdx] : '',
      });
    }
    return result;
  }

  function parseFile(text, filename) {
    var ext = filename.split('.').pop().toLowerCase();
    if (ext === 'json') return parseJSON(text);
    if (ext === 'csv') return parseCSV(text);
    try { return parseJSON(text); } catch (e) { /* ignore */ }
    try { return parseCSV(text); } catch (e2) { /* ignore */ }
    throw new Error('无法识别文件格式，请使用 JSON 或 CSV');
  }

  function showPreview(words) {
    var overlay = document.getElementById('modal-overlay');
    var content = document.getElementById('modal-content');

    var existingBank = Store.getWordBank();
    var existingMap = {};
    for (var i = 0; i < existingBank.length; i++) {
      existingMap[existingBank[i].word] = true;
    }
    var newCount = 0;
    var dupCount = 0;
    for (var i = 0; i < words.length; i++) {
      if (existingMap[words[i].word]) dupCount++;
      else newCount++;
    }

    var previewCount = Math.min(5, words.length);
    var rows = '';
    for (var i = 0; i < previewCount; i++) {
      rows += '<tr><td>' + escapeHtml(words[i].word) + '</td><td>' + escapeHtml(words[i].meaning) + '</td><td>' + escapeHtml(words[i].phonetic || '-') + '</td></tr>';
    }

    var conflictInfo = '';
    if (existingBank.length > 0) {
      conflictInfo = '<div style="margin:12px 0;padding:10px;background:rgba(255,193,7,0.15);border-radius:8px;font-size:13px;">' +
        '现有词库有 ' + existingBank.length + ' 个单词。本次导入：' + newCount + ' 个新词，' + dupCount + ' 个重复</div>';
    }

    content.innerHTML =
      '<h3 style="margin-bottom:12px;">📋 导入预览（前 ' + previewCount + ' 条）</h3>' +
      conflictInfo +
      '<table class="preview-table"><thead><tr><th>单词</th><th>释义</th><th>音标</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p style="font-size:13px;color:#666;margin:8px 0;">共 ' + words.length + ' 条记录</p>' +
      (existingBank.length > 0 ?
        '<div style="margin-top:16px;">' +
        '<p style="font-size:14px;font-weight:600;margin-bottom:10px;">冲突处理方式：</p>' +
        '<div class="btn-row">' +
        '<button class="btn-glass btn-danger" id="import-overwrite">覆盖（清空现有）</button>' +
        '<button class="btn-glass btn-success" id="import-merge">合并（追加新词）</button>' +
        '</div></div>'
        :
        '<div class="btn-row" style="margin-top:16px;"><button class="btn-glass btn-success" id="import-confirm">确认导入</button></div>'
      ) +
      '<div class="btn-row"><button class="btn-glass" id="import-cancel">取消</button></div>';

    overlay.classList.remove('hidden');

    overlay.onclick = function (e) {
      if (e.target === overlay) {
        overlay.classList.add('hidden');
      }
    };

    document.getElementById('import-cancel').onclick = function () {
      overlay.classList.add('hidden');
    };

    if (existingBank.length > 0) {
      document.getElementById('import-overwrite').onclick = function () {
        doImport(words, 'overwrite');
        overlay.classList.add('hidden');
      };
      document.getElementById('import-merge').onclick = function () {
        doImport(words, 'merge');
        overlay.classList.add('hidden');
      };
    } else {
      document.getElementById('import-confirm').onclick = function () {
        doImport(words, 'overwrite');
        overlay.classList.add('hidden');
      };
    }
  }

  function doImport(words, mode) {
    var bank;
    if (mode === 'overwrite') {
      bank = [];
      Store.setBatches([]);
      Store.setReviewRecords({});
    } else {
      bank = Store.getWordBank();
    }

    var existingMap = {};
    for (var i = 0; i < bank.length; i++) {
      existingMap[bank[i].word] = i;
    }

    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      w.id = Store.generateId();
      if (mode === 'merge' && existingMap.hasOwnProperty(w.word)) {
        bank[existingMap[w.word]].meaning = w.meaning;
        if (w.phonetic) bank[existingMap[w.word]].phonetic = w.phonetic;
      } else {
        bank.push(w);
      }
    }

    Store.setWordBank(bank);
    if (typeof LearnPage !== 'undefined') LearnPage.reset();
    if (typeof ReviewPage !== 'undefined') ReviewPage.refresh();
    if (typeof MatchPage !== 'undefined') MatchPage.refresh();
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function init() {
    var btnImport = document.getElementById('btn-import');
    var fileInput = document.getElementById('file-input');

    btnImport.addEventListener('click', function () {
      fileInput.click();
    });

    fileInput.addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var words = parseFile(ev.target.result, file.name);
          if (words.length === 0) {
            alert('文件中没有有效的单词数据');
            return;
          }
          showPreview(words);
        } catch (err) {
          alert('解析失败：' + err.message);
        }
      };
      reader.readAsText(file);
      fileInput.value = '';
    });
  }

  return {
    init: init,
    parseFile: parseFile,
  };
})();
