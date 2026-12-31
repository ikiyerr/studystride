export function priorityScore(assignment, date) {
  const daysLeft = Math.max(
    0,
    (Date.parse(assignment.due) - Date.parse(date))
      / 86400000
  );

  const urgency = 120 / (daysLeft + 1);
  const difficulty = assignment.difficulty * 5;
  const confidence = (6 - assignment.confidence) * 9;
  const workload = Math.min(
    assignment.remaining / 30,
    12
  );

  return urgency + difficulty + confidence + workload;

}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function generatePlan(
  assignments,
  dailyMinutes,
  blockMinutes = 45,
  completedSessions = []
) {
  const tasks = assignments.map(assignment => {
    const completedMinutes = completedSessions
      .filter(session =>
        session.assignmentId === assignment.id
      )
      .reduce((total, session) =>
        total + session.minutes,
        0
      );

    return {
      ...assignment,
      remaining: Math.max(
        0,
        assignment.minutes - completedMinutes
      )
    };
  });

  const today = dateKey(new Date());
  const plan = [];

  for (let day = 0; day < 7; day++) {
    const date = new Date(today + 'T12:00:00');
    date.setDate(date.getDate() + day);

    const currentDate = dateKey(date);
    const completedToday = completedSessions
        .filter(session => session.date === currentDate)
        .reduce((total, session) => total + session.minutes, 0);

    let minutesLeft = Math.max(
    0,
    dailyMinutes - completedToday
    );
    
    const sessions = [];

    while (minutesLeft > 0) {
      const available = tasks.filter(task =>
        task.remaining > 0 &&
        (task.due >= currentDate || task.due < today)
      );

      if (available.length === 0) break;

      available.sort(
        (a, b) =>
          priorityScore(b, currentDate) -
          priorityScore(a, currentDate)
      );

      const task = available[0];

      const minutes = Math.min(
        blockMinutes,
        task.remaining,
        minutesLeft
      );

      sessions.push({
        assignmentId: task.id,
        title: task.title,
        course: task.course,
        minutes: minutes
      });

      task.remaining -= minutes;
      minutesLeft -= minutes;
    }

    plan.push({
      date: currentDate,
      sessions: sessions
    });
  }

  return {
    days: plan,
    unmet: tasks.filter(task => task.remaining > 0)
  };
}