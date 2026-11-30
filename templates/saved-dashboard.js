function showSavedDashboard(stats) {
  const activity = stats.activity || {};
  const rooms = Object.entries(activity.channels || {});
  const months = Object.entries(stats.months || {}).sort((a,b)=>b[1]-a[1]);
  const topMonth = months[0];
  const format = (number, options) => number.toLocaleString('sv-SE', options);
  updateDiscoveries(0, 0, {
    messages: stats.messages, channel: stats.channels || null, channelCount: stats.count,
    emoji: stats.emoji || null, uses: stats.uses, days: stats.days, reactions: stats.reactions,
    streak: activity.longestStreak, first: activity.firstDay, last: activity.lastDay,
    month: topMonth?.[0], monthCount: topMonth?.[1], months: stats.months && months.length,
    replies: activity.replies, rooms: activity.channels && rooms.filter(([,r])=>r.messages>0).length,
    average: stats.days && format(stats.messages/stats.days,{maximumFractionDigits:1}),
    share: activity.replies != null && stats.messages ? format(activity.replies/stats.messages,{style:'percent'}) : null
  }, true);
  function metric(id,value,caption='') {
    const field=document.getElementById(id);
    field.textContent=value;
    field.nextElementSibling.textContent=caption;
    field.closest('article').hidden=false;
  }
  for (const [id,counts] of [['peak-day',activity.days],['peak-weekday',activity.weekdays]]) {
    const entries=Object.entries(counts || {});
    if (!entries.length) continue;
    const max=Math.max(...entries.map(([,n])=>n));
    metric(id,format(max),entries.filter(([,n])=>n===max).map(([label])=>label).join(', '));
  }
  for (const row of document.querySelectorAll('tr[id^="ch-"]')) {
    const room=activity.channels?.[row.id.slice(3)];
    row.hidden=!room;
    if (!room) continue;
    [room.messages,room.days,room.replies,room.reactions].forEach((value,i)=>row.cells[i+1].textContent=value ?? '—');
    row.cells[5].textContent='Sparad';
    row.cells[5].dataset.sync='done';
    row.querySelectorAll('[data-voice]').forEach(cell=>cell.textContent='—');
  }
  function duration(seconds) {
    if (seconds<60) return seconds+' s';
    const minutes=Math.floor(seconds/60);
    return minutes<60 ? minutes+' min' : Math.floor(minutes/60)+' tim '+minutes%60+' min';
  }
  if (stats.voice?.seconds != null) metric('voice-total',duration(stats.voice.seconds));
  for (const voice of stats.voice?.channels || []) {
    const row=document.getElementById('ch-'+voice.channel_id);
    if (!row) continue;
    for (const [key,value] of [['time',duration(voice.voice_seconds)],['stream',duration(voice.stream_seconds)],['visits',voice.visits]]) {
      const cell=row.querySelector('[data-voice="'+key+'"]');
      if (cell) cell.textContent=value;
    }
  }
  const highlights=Object.entries(activity.highlights || {});
  renderHighlights(highlights);
  document.querySelector('#post-status').textContent=highlights.length ? '' : 'Inga sparade höjdpunkter.';
  document.querySelector('#sync-label').textContent='Sparat filmunderlag';
}
