
import { useState, useEffect } from 'react';
import { generatePlan } from './planner.js';
import './App.css';

function StatCard({ title, value }) {
  return (
    <div className="stat-card">
      <p>{title}</p>
      <h2>{value}</h2>
    </div>
  );
}

function App() {
  const [assignments, setAssignments] = useState(() => {
    try {
      const saved = localStorage.getItem('assignments');
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [activePage, setActivePage] = useState('Study Plan');
  const [editingId, setEditingId] = useState(null);
  const [dailyMinutes, setDailyMinutes] = useState(120);

  const [completedSessions, setCompletedSessions] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('completedSessions')
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    title: '',
    course: '',
    due: '',
    minutes: 60,
    difficulty: 3,
    confidence: 3
  });

  // Save assignments
  useEffect(() => {
    localStorage.setItem(
      'assignments',
      JSON.stringify(assignments)
    );
  }, [assignments]);

  // Save completed study sessions
  useEffect(() => {
    localStorage.setItem(
      'completedSessions',
      JSON.stringify(completedSessions)
    );
  }, [completedSessions]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  function resetForm() {
    setEditingId(null);

    setForm({
      title: '',
      course: '',
      due: '',
      minutes: 60,
      difficulty: 3,
      confidence: 3
    });

    setShowForm(false);
  }

  function deleteAssignment(id) {
    setAssignments(previous =>
      previous.filter(assignment => assignment.id !== id)
    );

    setCompletedSessions(previous =>
      previous.filter(session => session.assignmentId !== id)
    );

    if (editingId === id) {
      resetForm();
    }
  }

  function editAssignment(assignment) {
    setForm({
      title: assignment.title,
      course: assignment.course,
      due: assignment.due,
      minutes: assignment.minutes,
      difficulty: assignment.difficulty,
      confidence: assignment.confidence
    });

    setEditingId(assignment.id);
    setShowForm(true);
  }

  function addAssignment(event) {
    event.preventDefault();

    if (!form.title.trim() || !form.course.trim()) return;

    const newAssignment = {
      id: editingId ?? crypto.randomUUID(),
      title: form.title.trim(),
      course: form.course.trim(),
      due: form.due,
      minutes: Number(form.minutes),
      difficulty: Number(form.difficulty),
      confidence: Number(form.confidence)
    };

    if (editingId !== null) {
      setAssignments(previous =>
        previous.map(assignment =>
          assignment.id === editingId
            ? newAssignment
            : assignment
        )
      );
    } else {
      setAssignments(previous => [
        ...previous,
        newAssignment
      ]);
    }

    resetForm();
  }

  // Mark a study session as completed
  function completeSession(session, date) {
    const id = crypto.randomUUID();

    setCompletedSessions(previous => {
      const assignment = assignments.find(
        task => task.id === session.assignmentId
      );

      if (!assignment) return previous;

      const alreadyCompleted = previous
        .filter(s => s.assignmentId === session.assignmentId)
        .reduce((total, s) => total + s.minutes, 0);

      const minutes = Math.min(
        session.minutes,
        assignment.minutes - alreadyCompleted
      );

      if (minutes <= 0) return previous;

      return [
        ...previous,
        {
          id,
          assignmentId: session.assignmentId,
          title: session.title,
          date,
          minutes
        }
      ];
    });
  }

  // Calculate dashboard statistics
  const totalMinutes = assignments.reduce(
    (total, assignment) => total + assignment.minutes,
    0
  );

  const completedMinutes = completedSessions.reduce(
    (total, session) => total + session.minutes,
    0
  );

  const activeAssignments = assignments.filter(assignment => {
    const completed = completedSessions
      .filter(session => session.assignmentId === assignment.id)
      .reduce((total, session) => total + session.minutes, 0);

    return completed < assignment.minutes;
  });

  const upcoming = activeAssignments.filter(assignment => {
    const deadline = new Date(assignment.due + 'T23:59:59');

    const daysLeft =
      (deadline - new Date()) / (1000 * 60 * 60 * 24);

    return daysLeft >= 0 && daysLeft <= 7;
  }).length;
  const completedAssignments = assignments.length - activeAssignments.length;

  const progressPercent = totalMinutes > 0
    ? Math.min(100, Math.round(
      (completedMinutes / totalMinutes) * 100
    ))
    : 0;

  // Generate the personalized weekly study plan
  const studyPlan = generatePlan(
    assignments,
    dailyMinutes,
    45,
    completedSessions
  );

  return (
    <div className="app">

      <aside className="sidebar">
        <h2 className="logo">StudyStride</h2>

        <nav>
          {['Study Plan', 'Assignments', 'Progress'].map(page => (
          <button
            key={page}
            type="button"
            className={`nav-item ${activePage === page ? 'active' : ''}`}
            onClick={() => setActivePage(page)}
          >
            {page}
          </button>
        ))}
        </nav>
      </aside>

      <main className="dashboard">

        <header className="header">
          <span>Workspace / {activePage}</span>

          <button
            className="add-button"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setShowForm(true);
              }
            }}
          >
            {showForm ? 'Cancel' : '+ Add Assignment'}
          </button>
        </header>

        <h1>Make time for what matters.</h1>

        <p className="subtitle">
          Your personalized study planner.
        </p>

        <div className="stats">

          <StatCard
            title="Active Assignments"
            value={activeAssignments.length}
          />

          <StatCard
            title="Due Within 7 Days"
            value={upcoming}
          />

          <StatCard
            title="Estimated Study Time"
            value={`${Number((totalMinutes / 60).toFixed(1))}h`}
          />

          <StatCard
            title="Completed Study Time"
            value={`${completedMinutes} min`}
          />

        </div>

        {showForm && (
          <form
            className="assignment-form"
            onSubmit={addAssignment}
          >

            <h2>
              {editingId !== null
                ? 'Edit Assignment'
                : 'Add Assignment'}
            </h2>

            <label>Assignment Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
            />

            <label>Course</label>
            <input
              name="course"
              value={form.course}
              onChange={handleChange}
              required
            />

            <label>Deadline</label>
            <input
              type="date"
              name="due"
              value={form.due}
              onChange={handleChange}
              required
            />

            <label>Estimated Study Minutes</label>
            <input
              type="number"
              name="minutes"
              min="5"
              max="2400"
              value={form.minutes}
              onChange={handleChange}
              required
            />

            <label>Difficulty (1–5)</label>
            <input
              type="number"
              name="difficulty"
              min="1"
              max="5"
              value={form.difficulty}
              onChange={handleChange}
              required
            />

            <label>Confidence (1–5)</label>
            <input
              type="number"
              name="confidence"
              min="1"
              max="5"
              value={form.confidence}
              onChange={handleChange}
              required
            />

            <button className="add-button" type="submit">
              Save Assignment
            </button>

          </form>
        )}
        
        <section className="study-plan">

          <h2>Your Next 7 Days</h2>

          <label>Daily Study Time: </label>

          <select
            value={dailyMinutes}
            onChange={event =>
              setDailyMinutes(Number(event.target.value))
            }
          >
            <option value={60}>1 hour</option>
            <option value={120}>2 hours</option>
            <option value={180}>3 hours</option>
            <option value={240}>4 hours</option>
          </select>

          <div className="week-grid">

            {studyPlan.days.map(day => (
              <div className="day-card" key={day.date}>

                <h3>
                  {new Date(
                    day.date + 'T12:00:00'
                  ).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric'
                  })}
                </h3>

                {day.sessions.length === 0 && (
                  <p>No sessions scheduled</p>
                )}

                {day.sessions.map((session, index) => (
                  <div className="study-session" key={index}>

                    <small>{session.course}</small>
                    <h4>{session.title}</h4>
                    <p>{session.minutes} min</p>

                    {day.date === studyPlan.days[0].date && (
                      <button
                        className="complete-button"
                        onClick={() =>
                          completeSession(session, day.date)
                        }
                      >
                        Mark Complete
                      </button>
                    )}

                  </div>
                ))}

              </div>
            ))}

          </div>

          {studyPlan.unmet.length > 0 && (
            <p className="schedule-warning">
              Some assignments do not fit within your available
              study time or deadlines.
            </p>
          )}

        </section>
        {activePage === 'Assignments' && (
        <section className="assignment-list">

          <h2>Your Assignments</h2>

          {assignments.length === 0 && (
            <p>No assignments yet. Add your first assignment!</p>
          )}

          {assignments.map(assignment => (
            <div className="assignment-card" key={assignment.id}>

              <p>{assignment.course}</p>
              <h3>{assignment.title}</h3>
              <p>Due: {assignment.due}</p>
              <p>{assignment.minutes} minutes of study time</p>

              <button
                className="delete-button"
                onClick={() => deleteAssignment(assignment.id)}
              >
                Delete
              </button>

              <button
                className="edit-button"
                onClick={() => editAssignment(assignment)}
              >
                Edit
              </button>

            </div>
          ))}

        </section>
        )}
        {activePage === 'Study Plan' && (
        <section className="progress-section" id="progress">

          <h2>Your Progress</h2>

          <div className="progress-header">
            <span>Study plan completion</span>
            <strong>{progressPercent}%</strong>
          </div>

          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p>
            {completedMinutes} of {totalMinutes} estimated
            minutes completed
          </p>

          <div className="stats">

            <StatCard
              title="Assignments Completed"
              value={`${completedAssignments} / ${assignments.length}`}
            />

            <StatCard
              title="Completed Sessions"
              value={completedSessions.length}
            />

          </div>

          <h3>Study History</h3>

          {completedSessions.length === 0 && (
            <p>Complete a study session to see your progress here.</p>
          )}

          {[...completedSessions].reverse().map(session => (
            <div className="history-card" key={session.id}>

              <div>
                <h4>{session.title}</h4>
                <p>{session.date}</p>
              </div>

              <strong>{session.minutes} min</strong>

            </div>
            ))}

        </section>
        )}
      </main>
    </div>
  );
}

export default App;
