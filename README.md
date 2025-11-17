# OpenKore Macros Language Server

A Language Server Protocol (LSP) for [OpenKore](https://openkore.com/) macros. This extension provides IDE features for editing OpenKore macro files.

## Features

-   **Syntax Highlighting**: While not directly provided by the LSP, this extension defines the `openkore-macro` language, which can be used by themes for highlighting.
-   **Completions**: Get suggestions for keywords and parameters used in OpenKore macros.
-   **Diagnostics**: Basic validation and error checking for your macro files.

## Usage

1.  Install the extension from the VS Code Marketplace.
2.  Open a file with the `.txt` extension that contains OpenKore macros, or a file named `macros.txt`.
3.  The extension will automatically activate and provide language features.

The language ID for OpenKore macros is `openkore-macro`.

## Development

This project is a monorepo containing the client (VS Code extension) and the server (the LSP).

-   `client/`: The VS Code extension that runs in the editor.
-   `server/`: The language server that provides the features.
-   `tests/`: Contains sample macro files for testing.

### Build

To build the project, you need to have [Bun](https://bun.sh/) installed.

```bash
# Install dependencies for both client and server
bun install

# Compile the TypeScript code
bun run compile

# Watch for changes and recompile
bun run watch
```

### Run

You can run the extension in a new VS Code window by pressing `F5` in the main editor. This will open the Extension Development Host.

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

[MIT](./LICENSE)
