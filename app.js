var App = (function () {
  var MACARON_HUES = [0, 30, 50, 80, 120, 170, 200, 240, 280, 320];
  var currentHue = 0;
  var currentSat = 60;
  var currentLit = 85;

  function randomTheme() {
    currentHue = MACARON_HUES[Math.floor(Math.random() * MACARON_HUES.length)] + Math.floor(Math.random() * 20 - 10);
    currentSat = 50 + Math.floor(Math.random() * 20);
    currentLit = 80 + Math.floor(Math.random() * 10);
    document.documentElement.style.setProperty('--theme-h', currentHue);
    document.documentElement.style.setProperty('--theme-s', currentSat + '%');
    document.documentElement.style.setProperty('--theme-l', currentLit + '%');
  }

  function themeColor() {
    return 'hsl(' + currentHue + ',' + currentSat + '%,' + currentLit + '%)';
  }

  function generateShapes() {
    var container = document.getElementById('bg-shapes');
    container.innerHTML = '';
    var count = 4 + Math.floor(Math.random() * 5);
    var shapes = ['circle', 'square', 'triangle'];
    var color = themeColor();

    for (var i = 0; i < count; i++) {
      var div = document.createElement('div');
      var shape = shapes[Math.floor(Math.random() * shapes.length)];
      var size = 40 + Math.floor(Math.random() * 80);
      var x = Math.floor(Math.random() * 100);
      var y = Math.floor(Math.random() * 100);
      var opacity = 0.3 + Math.random() * 0.1;
      var duration = 6 + Math.random() * 2;
      var delay = Math.random() * -8;

      div.className = 'bg-shape ' + shape;
      div.style.left = x + '%';
      div.style.top = y + '%';
      div.style.opacity = opacity;
      div.style.animationDuration = duration + 's';
      div.style.animationDelay = delay + 's';

      if (shape === 'triangle') {
        var halfSize = size / 2;
        div.style.borderLeftWidth = halfSize + 'px';
        div.style.borderRightWidth = halfSize + 'px';
        div.style.borderBottomWidth = size + 'px';
        div.style.borderBottomColor = color;
      } else {
        div.style.width = size + 'px';
        div.style.height = size + 'px';
        div.style.background = color;
      }

      container.appendChild(div);
    }
  }

  function switchPage(pageName) {
    var pages = document.querySelectorAll('.page');
    for (var i = 0; i < pages.length; i++) {
      pages[i].classList.remove('active');
    }
    document.getElementById('page-' + pageName).classList.add('active');

    var tabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.remove('active');
      if (tabs[i].dataset.page === pageName) {
        tabs[i].classList.add('active');
      }
    }

    randomTheme();
    generateShapes();

    if (pageName === 'learn') LearnPage.render();
    else if (pageName === 'review') ReviewPage.render();
    else if (pageName === 'match') MatchPage.render();
  }

  function init() {
    randomTheme();
    generateShapes();

    LearnPage.init();
    ReviewPage.init();
    MatchPage.init();
    ImportModule.init();

    var tabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        switchPage(this.dataset.page);
      });
    }

    LearnPage.render();
  }

  return {
    init: init,
    switchPage: switchPage,
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  App.init();
});
