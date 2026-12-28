/** @file The shared screen: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawArrivals } from './arrivals.js';

receiveViews(null, drawArrivals);
