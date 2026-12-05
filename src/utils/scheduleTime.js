const MINUTES_PER_DAY = 24 * 60;
const MAX_TIME_MINUTES = MINUTES_PER_DAY - 1; // 23:59

/**
 * Parse "HH:MM" string into total minutes since 00:00, or null if invalid.
 */
export const parseTimeToMinutes = (timeStr) => {
  if (typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
};

/**
 * Format total minutes since 00:00 (clamped to 00:00..23:59) into "HH:MM".
 */
export const formatMinutesToTime = (totalMinutes) => {
  const clamped = Math.max(0, Math.min(MAX_TIME_MINUTES, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

/**
 * Synchronize start time, end time, and duration (minutes) when one field changes.
 *
 * @param {object} params
 * @param {'waktu_mulai_time'|'waktu_selesai_time'|'durasi_menit'} params.field
 * @param {string|number} params.value
 * @param {string} params.waktu_mulai_time
 * @param {string} params.waktu_selesai_time
 * @param {string|number} params.durasi_menit
 * @returns {{ waktu_mulai_time: string, waktu_selesai_time: string, durasi_menit: string|number }}
 */
export const syncScheduleTime = ({
  field,
  value,
  waktu_mulai_time = '',
  waktu_selesai_time = '',
  durasi_menit = 90
}) => {
  let nextStart = waktu_mulai_time;
  let nextEnd = waktu_selesai_time;
  let nextDur = durasi_menit;

  if (field === 'waktu_mulai_time') {
    nextStart = value;
    const startMin = parseTimeToMinutes(value);
    const dur = parseInt(durasi_menit, 10);
    if (startMin !== null && Number.isFinite(dur) && dur > 0) {
      const rawEnd = startMin + dur;
      if (rawEnd > MAX_TIME_MINUTES) {
        if (startMin < MAX_TIME_MINUTES) {
          nextEnd = formatMinutesToTime(MAX_TIME_MINUTES);
          nextDur = MAX_TIME_MINUTES - startMin;
        }
      } else {
        nextEnd = formatMinutesToTime(rawEnd);
      }
    }
    return { waktu_mulai_time: nextStart, waktu_selesai_time: nextEnd, durasi_menit: nextDur };
  }

  if (field === 'durasi_menit') {
    nextDur = value;
    const dur = parseInt(value, 10);
    if (Number.isFinite(dur) && dur > 0) {
      const startMin = parseTimeToMinutes(waktu_mulai_time);
      if (startMin !== null) {
        nextEnd = formatMinutesToTime(Math.min(MAX_TIME_MINUTES, startMin + dur));
      } else {
        const endMin = parseTimeToMinutes(waktu_selesai_time);
        if (endMin !== null) {
          nextStart = formatMinutesToTime(Math.max(0, endMin - dur));
        }
      }
    }
    return { waktu_mulai_time: nextStart, waktu_selesai_time: nextEnd, durasi_menit: nextDur };
  }

  if (field === 'waktu_selesai_time') {
    nextEnd = value;
    const endMin = parseTimeToMinutes(value);
    const startMin = parseTimeToMinutes(waktu_mulai_time);
    if (endMin !== null && startMin !== null) {
      if (endMin > startMin) {
        nextDur = endMin - startMin;
      }
    } else if (endMin !== null && startMin === null) {
      const dur = parseInt(durasi_menit, 10);
      if (Number.isFinite(dur) && dur > 0 && endMin - dur >= 0) {
        nextStart = formatMinutesToTime(endMin - dur);
      }
    }
    return { waktu_mulai_time: nextStart, waktu_selesai_time: nextEnd, durasi_menit: nextDur };
  }

  return { waktu_mulai_time: nextStart, waktu_selesai_time: nextEnd, durasi_menit: nextDur };
};
