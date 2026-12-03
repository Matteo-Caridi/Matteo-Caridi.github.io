// A tiny version of the Turni grid: one shift, moved by dragging or with Alt + arrows.
(function () {
  const root = document.querySelector('[data-demo-grid]');
  if (!root) return;

  const rows = [...root.querySelectorAll('tbody tr')];
  const people = rows.map((row) => row.querySelector('th').textContent);
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const status = root.querySelector('.demo-status');
  const time = '07:00–15:00';
  let position = { row: 0, col: 0 };

  const shift = document.createElement('button');
  shift.type = 'button';
  shift.className = 'demo-shift';
  shift.textContent = time;

  function cell(row, col) {
    return rows[row].querySelectorAll('td')[col];
  }

  function label() {
    return `${time}, ${people[position.row]}, ${days[position.col]}. Hold Alt and use the arrow keys to move.`;
  }

  function place(row, col, announce) {
    position = { row, col };
    cell(row, col).append(shift);
    shift.setAttribute('aria-label', label());
    if (announce) status.textContent = `Shift moved: ${people[row]}, ${days[col]}, ${time}.`;
  }

  shift.addEventListener('keydown', (event) => {
    const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (!event.altKey || !moves[event.key]) return;
    event.preventDefault();
    const [dr, dc] = moves[event.key];
    const row = position.row + dr;
    const col = position.col + dc;
    if (row < 0 || row >= rows.length || col < 0 || col >= days.length) {
      status.textContent = 'The shift is already at the edge of the week.';
      return;
    }
    place(row, col, true);
    shift.focus();
  });

  // Pointer drag: starts after a few pixels, so a tap stays a tap.
  let drag = null;
  let target = null;

  shift.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, y: event.clientY, active: false };
    shift.setPointerCapture(event.pointerId);
  });

  shift.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.active && Math.hypot(dx, dy) < 6) return;
    drag.active = true;
    shift.classList.add('is-dragging');
    shift.style.transform = `translate(${dx}px, ${dy}px)`;
    shift.style.pointerEvents = 'none';
    const under = document.elementFromPoint(event.clientX, event.clientY)?.closest('td');
    shift.style.pointerEvents = '';
    if (target && target !== under) target.classList.remove('is-target');
    target = under && root.contains(under) ? under : null;
    target?.classList.add('is-target');
  });

  function endDrag() {
    if (!drag) return;
    const moved = drag.active;
    drag = null;
    shift.classList.remove('is-dragging');
    shift.style.transform = '';
    if (moved && target) {
      const row = rows.indexOf(target.parentElement);
      const col = [...target.parentElement.querySelectorAll('td')].indexOf(target);
      target.classList.remove('is-target');
      target = null;
      if (row !== position.row || col !== position.col) place(row, col, true);
      shift.focus();
    }
  }

  shift.addEventListener('pointerup', endDrag);
  shift.addEventListener('pointercancel', endDrag);

  place(0, 0, false);
})();
