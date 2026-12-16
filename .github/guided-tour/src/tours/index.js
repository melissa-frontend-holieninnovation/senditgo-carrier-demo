import { onRoad } from './on-road.js';
import { rosterAuto } from './dispatch-practice.js';
import { replanOrders } from './replan-orders.js';
// Every tour the demo offers. Add a tour by importing it here.

import { dispatcherDay } from './dispatcher-day.js';
import { insight } from './insight.js';
import { orderManagement } from './order-management.js';
import { orderStatus } from './order-status.js';
import { roster } from './roster.js';
import { routePlanning } from './route-planning.js';
import { runSheets } from './run-sheets.js';

export const tours = [dispatcherDay, roster, orderManagement, orderStatus, runSheets, routePlanning, insight, replanOrders, rosterAuto, onRoad];
