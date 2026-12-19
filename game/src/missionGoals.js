// Staged mission goals. Goals are real objects with progress; the HUD checklist,
// stage advance and debrief all read the same list.

import { sortieGoals } from './sortieBoard.js';

export function initMission(state, sortie) {
  state.goals = sortieGoals(sortie).map((goal) => ({
    ...goal,
    progress: 0,
    done: false,
    dropped: false,
  }));
  state.stageIndex = 0;
  return state.goals;
}

export function currentStageGoals(state) {
  const stage = state.stageIndex ?? 0;
  return (state.goals ?? []).filter((goal) => goal.stageIndex === stage);
}

export function hudGoals(state, sortie) {
  const goals = state.goals ?? [];
  const stageIndex = state.stageIndex ?? 0;
  const isFinalStage = sortie?.special?.final && stageIndex === (sortie.stages?.length ?? 1) - 1;
  if (isFinalStage) return goals;
  return goals.filter((goal) => goal.stageIndex === stageIndex);
}

export function incrementGoal(state, type, amount = 1) {
  const active = currentStageGoals(state);
  let targets = active.filter((goal) => goal.type === type && !goal.done);
  if (targets.length === 0) targets = (state.goals ?? []).filter((goal) => goal.type === type && !goal.done);
  const changed = [];
  for (const goal of targets) {
    goal.progress = Math.min(goal.target, goal.progress + amount);
    if (goal.progress >= goal.target) goal.done = true;
    changed.push(goal);
  }
  return changed;
}

export function setGoalProgressById(state, id, progress) {
  const goal = (state.goals ?? []).find((item) => item.id === id);
  if (!goal) return null;
  goal.progress = Math.max(0, Math.min(goal.target, progress));
  goal.done = goal.progress >= goal.target;
  return goal;
}

export function completeGoalById(state, id) {
  const goal = (state.goals ?? []).find((item) => item.id === id);
  if (!goal) return null;
  goal.progress = goal.target;
  goal.done = true;
  return goal;
}

export function reduceGoalTarget(state, type, delta) {
  const goal = (state.goals ?? []).find((item) => item.type === type && !item.done);
  if (!goal) return null;
  goal.target = Math.max(goal.progress, goal.target - delta);
  goal.done = goal.progress >= goal.target;
  return goal;
}

export function stageComplete(state) {
  const stageGoals = currentStageGoals(state);
  return stageGoals.length > 0 && stageGoals.every((goal) => goal.done);
}

export function advanceStageIfComplete(state, sortie) {
  let advanced = 0;
  while (stageComplete(state) && (state.stageIndex ?? 0) < (sortie.stages?.length ?? 1)) {
    state.stageIndex = (state.stageIndex ?? 0) + 1;
    advanced += 1;
    if (state.stageIndex >= (sortie.stages?.length ?? 1)) break;
  }
  return { advanced, completedSortie: (state.stageIndex ?? 0) >= (sortie.stages?.length ?? 1) };
}

export function goalCounts(state, sortie = null) {
  const goals = sortie ? hudGoals(state, sortie) : (state.goals ?? []);
  const done = goals.filter((goal) => goal.done).length;
  return { done, total: goals.length };
}

export function formatGoalLabel(goal) {
  if (goal.done) return goal.label;
  if (goal.type === 'rings') return `${goal.label} ${goal.progress}/${goal.target}`;
  if (goal.type === 'gates') {
    if (goal.label === 'Hold speed gates') return `Hold speed gates ${goal.progress}/${goal.target} on speed`;
    return `${goal.label} ${goal.progress}/${goal.target}`;
  }
  return goal.label;
}

export function checklistRows(state, sortie) {
  return hudGoals(state, sortie).map((goal) => ({
    id: goal.id,
    label: formatGoalLabel(goal),
    done: goal.done,
    progress: goal.progress,
    target: goal.target,
    type: goal.type,
  }));
}

export function goalSummary(state, sortie) {
  const counts = goalCounts(state, sortie);
  return {
    stage: (state.stageIndex ?? 0) + 1,
    stages: sortie?.stages?.length ?? 1,
    done: counts.done,
    total: counts.total,
    rows: checklistRows(state, sortie),
  };
}
