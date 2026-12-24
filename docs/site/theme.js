// The team you complete: each tap takes a spot, the next free one is always orange.
{
  const team = document.querySelector('.team');
  if (team) {
    const spots = [...team.querySelectorAll('button')];
    const bars = [...team.querySelectorAll('.spots i')];
    const output = team.querySelector('output');
    const taken = (spot) => spot.getAttribute('aria-pressed') === 'true';
    const draw = () => {
      const count = spots.filter(taken).length;
      const next = spots.find((spot) => !taken(spot));
      for (const spot of spots) {
        spot.classList.toggle('free', spot === next);
        spot.textContent = taken(spot) ? spot.dataset.name : spot === next ? team.dataset.you : '';
      }
      bars.forEach((bar, i) => {
        bar.className = i < count ? 'in' : i === count ? 'free' : '';
      });
      team.classList.toggle('full', !next);
      output.textContent = next
        ? team.dataset.left.replace('{n}', spots.length - count)
        : team.dataset.full;
    };
    for (const spot of spots)
      spot.addEventListener('click', () => {
        spot.setAttribute('aria-pressed', !taken(spot));
        draw();
      });
    draw();
  }
}
