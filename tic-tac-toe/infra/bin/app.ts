#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { TicTacToeStack } from '../lib/tic-tac-toe-stack';

const app = new App();

new TicTacToeStack(app, 'TicTacToeStack');
