# My Piggy Bank

A simple Electron desktop app for tracking savings in US dollars.

## Requirements
- Node.js and npm
- Windows, macOS, or Linux

## Install and run
1. Open a terminal in this folder.
2. Run `npm install`.
3. Run `npm start`.

## Build an installer
Run `npm run dist`. The installer or package will be created in the `dist` folder.

## Data storage
Your balance, savings goal, and transaction history are stored locally in Electron's application data folder in a file named `piggy-bank-data.json`.

The app does not connect to a bank account or send your savings information to a server.
