(function () {
  var img = document.querySelector('.hero-media img');
  if (!img) return;
  function start() { img.classList.add('ready'); }
  if (img.decode) img.decode().then(start, start);
  else if (img.complete) start();
  else img.addEventListener('load', start, { once: true });
})();

(function () {
  var els = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) {
    els.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach(function (el) { io.observe(el); });
})();

(function () {
  var footer = document.querySelector('footer');
  var canvas = footer && footer.querySelector('.footer-paint');
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!footer || !canvas || !canHover || reduce) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var cellSize = 14;
  var paintSize = 8;
  var fadeDuration = 1100;
  var painted = new Map();
  var frame = 0;
  var width = 0;
  var height = 0;
  var pixelRatio = 1;
  canvas.hidden = false;

  function draw(now) {
    frame = 0;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(143,160,184,.07)';
    for (var y = cellSize / 2; y < height; y += cellSize) {
      for (var x = cellSize / 2; x < width; x += cellSize) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }

    var linkRects = Array.prototype.map.call(footer.querySelectorAll('a'), function (link) {
      return link.getBoundingClientRect();
    });
    painted.forEach(function (cell, key) {
      var alpha = (cell.expires - now) / fadeDuration;
      if (alpha <= 0) {
        painted.delete(key);
        return;
      }
      var left = cell.x - paintSize / 2;
      var top = cell.y - paintSize / 2;
      var coversLink = linkRects.some(function (rect) {
        return left < rect.right && left + paintSize > rect.left &&
          top < rect.bottom && top + paintSize > rect.top;
      });
      if (coversLink) return;
      ctx.globalAlpha = alpha * 0.3;
      ctx.fillStyle = '#6cc7ff';
      ctx.fillRect(left, top, paintSize, paintSize);
    });
    ctx.globalAlpha = 1;

    if (painted.size) frame = window.requestAnimationFrame(draw);
  }

  function resize() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    var rect = footer.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw(performance.now());
  }

  function paint(event) {
    if (event.pointerType === 'touch') return;
    var rect = canvas.getBoundingClientRect();
    var col = Math.round((event.clientX - rect.left) / cellSize);
    var row = Math.round((event.clientY - rect.top) / cellSize);
    var now = performance.now();

    for (var dy = -2; dy <= 2; dy++) {
      for (var dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 5) continue;
        var x = (col + dx) * cellSize + cellSize / 2;
        var y = (row + dy) * cellSize + cellSize / 2;
        var key = (col + dx) + ':' + (row + dy);
        painted.set(key, { x: x, y: y, expires: now + fadeDuration });
      }
    }

    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  footer.addEventListener('pointermove', paint, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  resize();
})();
