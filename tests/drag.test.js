import test from 'node:test';
import assert from 'node:assert/strict';
import { SIDES } from '../src/data.js';
import { benchUnit, createCampaign, getSideUnits, moveAdjustedUnit } from '../src/engine.js';
import {
  DRAG_THRESHOLD,
  canStartDrag,
  createDragState,
  getDragResult,
  moveDragState
} from '../src/drag.js';
import { setManualInitiative } from './helpers.js';

function dragTo(state, source, target, distance = 7) {
  let drag = createDragState(source, { pointerId: 1, x: 0, y: 0 });
  drag = moveDragState(drag, { x: distance, y: 0 });
  return getDragResult(state, drag, target);
}

function positions(units) {
  return units.filter((unit) => unit.hp > 0).map((unit) => [unit.id, unit.row, unit.col]).sort();
}

test('5 px bleiben ein Klick und 7 px beginnen ein Ziehen', () => {
  const state = createCampaign({ seed: 3200 });
  const unit = getSideUnits(state, SIDES.PLAYER)[0];
  const source = { kind: 'field', unitId: unit.id };
  let drag = createDragState(source, { pointerId: 4, x: 20, y: 30 });
  drag = moveDragState(drag, { x: 25, y: 30 });
  assert.equal(DRAG_THRESHOLD, 6);
  assert.equal(drag.dragging, false);
  assert.equal(getDragResult(state, drag, { kind: 'cell', row: 13, col: 0 }).action, 'click');
  drag = moveDragState(drag, { x: 27, y: 30 });
  assert.equal(drag.dragging, true);
  assert.equal(getDragResult(state, drag, { kind: 'cell', row: 13, col: 0 }).dragging, true);
});

test('Reserve auf freies Feld und Reserve auf eigene Einheit erzeugen die richtigen Vorschauen', () => {
  const state = createCampaign({ seed: 3201 });
  const benched = getSideUnits(state, SIDES.PLAYER)[0];
  const oldPosition = { row: benched.row, col: benched.col };
  const before = positions(state.units);
  benchUnit(state, SIDES.PLAYER, benched.id);
  const deployed = dragTo(state, { kind: 'reserve', unitId: benched.id }, { kind: 'cell', ...oldPosition });
  assert.equal(deployed.action, 'deploy');
  assert.equal(deployed.allowed, true);
  assert.deepEqual(positions(deployed.previewUnits), before);

  const swapState = createCampaign({ seed: 3202 });
  const reserve = swapState.roster[SIDES.PLAYER].find((unit) => !getSideUnits(swapState, SIDES.PLAYER).some((active) => active.id === unit.id));
  const target = getSideUnits(swapState, SIDES.PLAYER)[1];
  const swapped = dragTo(swapState, { kind: 'reserve', unitId: reserve.id }, { kind: 'cell', row: target.row, col: target.col });
  assert.equal(swapped.action, 'reserve-swap');
  assert.equal(swapped.allowed, true);
  assert.equal(swapped.previewUnits.some((unit) => unit.id === reserve.id && unit.row === target.row && unit.col === target.col), true);
  assert.equal(swapped.previewUnits.some((unit) => unit.id === target.id), false);
});

test('Feld auf freies Feld, Feld auf eigene Einheit und Feld in die Reserve sind erlaubt', () => {
  const state = createCampaign({ seed: 3203 });
  const [first, second] = getSideUnits(state, SIDES.PLAYER);
  const moved = dragTo(state, { kind: 'field', unitId: first.id }, { kind: 'cell', row: 13, col: 0 });
  assert.equal(moved.action, 'move');
  assert.equal(moved.previewUnits.find((unit) => unit.id === first.id).row, 13);
  assert.equal(moved.previewUnits.find((unit) => unit.id === first.id).col, 0);

  const swapped = dragTo(state, { kind: 'field', unitId: first.id }, { kind: 'cell', row: second.row, col: second.col });
  assert.equal(swapped.action, 'swap');
  assert.deepEqual(
    [swapped.previewUnits.find((unit) => unit.id === first.id).row, swapped.previewUnits.find((unit) => unit.id === first.id).col],
    [second.row, second.col]
  );
  assert.deepEqual(
    [swapped.previewUnits.find((unit) => unit.id === second.id).row, swapped.previewUnits.find((unit) => unit.id === second.id).col],
    [first.row, first.col]
  );

  const benched = dragTo(state, { kind: 'field', unitId: first.id }, { kind: 'reserve' });
  assert.equal(benched.action, 'bench');
  assert.equal(benched.allowed, true);
  assert.equal(benched.previewUnits.some((unit) => unit.id === first.id), false);
});

test('Verbotene Ziele und ein Klick ohne Schwelle lassen die Einheiten unverändert', () => {
  const state = createCampaign({ seed: 3204 });
  const unit = getSideUnits(state, SIDES.PLAYER)[0];
  const before = positions(state.units);
  const enemyTarget = dragTo(state, { kind: 'field', unitId: unit.id }, { kind: 'cell', row: 2, col: 0 });
  assert.equal(enemyTarget.action, 'cancel');
  assert.equal(enemyTarget.allowed, false);
  assert.deepEqual(positions(enemyTarget.previewUnits), before);
  const outside = dragTo(state, { kind: 'field', unitId: unit.id }, null);
  assert.equal(outside.action, 'cancel');
  assert.deepEqual(positions(outside.previewUnits), before);
  const reserve = state.roster[SIDES.PLAYER].find((unit) => !getSideUnits(state, SIDES.PLAYER).some((active) => active.id === unit.id));
  const free = { row: 13, col: 0 };
  while (state.units.some((unit) => unit.hp > 0 && unit.row === free.row && unit.col === free.col)) {
    free.col += 1;
  }
  const fullReserve = dragTo(state, { kind: 'reserve', unitId: reserve.id }, { kind: 'cell', ...free });
  assert.equal(fullReserve.allowed, false);
  assert.deepEqual(positions(fullReserve.previewUnits), before);
});

test('Bonusverschiebung per Ziehen ist ein einziger orthogonaler Zug', () => {
  const state = createCampaign({ seed: 3205 });
  setManualInitiative(state, SIDES.PLAYER, 2);
  const unit = getSideUnits(state, SIDES.PLAYER)[0];
  const target = { kind: 'cell', row: unit.row - 1, col: unit.col };
  const result = dragTo(state, { kind: 'field', unitId: unit.id }, target);
  assert.equal(result.action, 'adjust');
  assert.equal(result.allowed, true);
  assert.equal(result.previewUnits.find((candidate) => candidate.id === unit.id).facing, 'vor');
  moveAdjustedUnit(state, SIDES.PLAYER, unit.id, target);
  assert.equal(state.initiative.remaining, 1);
  assert.deepEqual(state.initiative.movedUnitIds, [unit.id]);
  assert.equal(canStartDrag(state, { kind: 'field', unitId: unit.id }), false);
  const occupied = dragTo(state, { kind: 'field', unitId: getSideUnits(state, SIDES.PLAYER)[1].id }, { kind: 'cell', row: unit.row, col: unit.col });
  assert.equal(occupied.allowed, false);
});

test('Während Computerplanung, Kampf und gegnerischem Bonus beginnt kein Ziehen', () => {
  const state = createCampaign({ seed: 3206 });
  const unit = getSideUnits(state, SIDES.PLAYER)[0];
  const source = { kind: 'field', unitId: unit.id };
  assert.equal(canStartDrag(state, source), true);
  assert.equal(canStartDrag(state, source, true), false);
  state.phase = 'aiPlanning';
  assert.equal(canStartDrag(state, source), false);
  state.phase = 'resolving';
  assert.equal(canStartDrag(state, source), false);
  state.phase = 'adjustment';
  setManualInitiative(state, SIDES.ENEMY, 2);
  assert.equal(canStartDrag(state, source), false);
});
