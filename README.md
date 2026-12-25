# ROVETS

Blog website written using React working in Vite with HMR and some ESLint rules. <br />
Was created using `npm create vite@latest rovets -- --template react`

Hosted on GitHub Pages: https://petroborovets.github.io/rovets/

<img width="1710" alt="Screenshot 2024-05-12 at 01 31 02" src="https://github.com/petroborovets/rovets/assets/6223083/dd30c066-8a5e-4a19-a007-c47160dad045">


### Pre-requirements:
1. Install homebrew by running: `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`.
2. Install nvm, check doc: https://github.com/nvm-sh/nvm?tab=readme-ov-file#install--update-script.
3. Install the Node version from `.nvmrc` by running `nvm install` in the project folder. After that, run `nvm use` in each new terminal.

### To start in dev mode run:
`npm install`<br />
`npm run dev`

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh
