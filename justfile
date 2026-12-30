set shell := ["bash", "-eu", "-o", "pipefail", "-c"]

# Show the available project commands.
default:
    @just --list

# Install the exact dependencies from package-lock.json.
install:
    npm ci

# Start the development server with hot reload.
start host="127.0.0.1" port="5173":
    npm run dev -- --host {{host}} --port {{port}}

# Run the complete automated test suite.
test:
    npm test

# Compile the static site for GitHub Pages at /my-chinese-not-good/.
compile:
    npm run build:pages

# Verify the compiled GitHub Pages files and asset paths.
verify:
    EXPECTED_BASE=/my-chinese-not-good/ npm run verify:dist

# Test, compile, and verify the GitHub Pages artifact.
check: test compile verify

# Compile and serve the GitHub Pages production build locally.
preview host="127.0.0.1" port="4173": compile
    npm run preview -- --host {{host}} --port {{port}}

# Compile the static site for a custom domain served from /.
compile-domain:
    VITE_BASE_PATH=/ npm run build

# Verify the compiled custom-domain files and asset paths.
verify-domain:
    EXPECTED_BASE=/ npm run verify:dist

# Compile and serve the custom-domain production build locally.
preview-domain host="127.0.0.1" port="4173": compile-domain
    VITE_BASE_PATH=/ npm run preview -- --host {{host}} --port {{port}}
