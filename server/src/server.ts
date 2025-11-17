import {
    createConnection,
    TextDocuments,
    ProposedFeatures,
    InitializeParams,
    DidChangeConfigurationNotification,
    CompletionItem,
    CompletionItemKind,
    TextDocumentPositionParams,
    TextDocumentSyncKind,
    InitializeResult,
    Diagnostic,
    DiagnosticSeverity,
} from "vscode-languageserver/node";

import { TextDocument } from "vscode-languageserver-textdocument";

// Create a connection for the server, using Node's IPC as a transport.
// Also include all preview / proposed LSP features.
const connection = createConnection(ProposedFeatures.all);

// Create a simple text document manager.
const documents: TextDocuments<TextDocument> = new TextDocuments(TextDocument);

let hasConfigurationCapability = false;
let hasWorkspaceFolderCapability = false;
let hasDiagnosticRelatedInformationCapability = false;

connection.onInitialize((params: InitializeParams) => {
    const capabilities = params.capabilities;

    // Does the client support the `workspace/configuration` request?
    // If not, we fall back using global settings.
    hasConfigurationCapability = !!(
        capabilities.workspace && !!capabilities.workspace.configuration
    );
    hasWorkspaceFolderCapability = !!(
        capabilities.workspace && !!capabilities.workspace.workspaceFolders
    );
    hasDiagnosticRelatedInformationCapability = !!(
        capabilities.textDocument &&
        capabilities.textDocument.publishDiagnostics &&
        capabilities.textDocument.publishDiagnostics.relatedInformation
    );

    const result: InitializeResult = {
        capabilities: {
            textDocumentSync: TextDocumentSyncKind.Incremental,
            // Tell the client that this server supports code completion.
            completionProvider: {
                resolveProvider: true,
            },
        },
    };
    if (hasWorkspaceFolderCapability) {
        result.capabilities.workspace = {
            workspaceFolders: {
                supported: true,
            },
        };
    }
    return result;
});

connection.onInitialized(() => {
    if (hasConfigurationCapability) {
        // Register for all configuration changes.
        connection.client.register(
            DidChangeConfigurationNotification.type,
            undefined
        );
    }
    if (hasWorkspaceFolderCapability) {
        connection.workspace.onDidChangeWorkspaceFolders((_event) => {
            connection.console.log("Workspace folder change event received.");
        });
    }
});

// The example settings
interface ExampleSettings {
    maxNumberOfProblems: number;
}

// The global settings, used when the `workspace/configuration` request is not supported by the client.
// Please note that this is not the case when using this server with the client provided in this example
// but could happen with other clients.
const defaultSettings: ExampleSettings = { maxNumberOfProblems: 1000 };
let globalSettings: ExampleSettings = defaultSettings;

// Cache the settings of all open documents
const documentSettings: Map<string, Thenable<ExampleSettings>> = new Map();

connection.onDidChangeConfiguration((change) => {
    if (hasConfigurationCapability) {
        // Reset all cached document settings
        documentSettings.clear();
    } else {
        globalSettings = <ExampleSettings>(
            (change.settings.languageServerExample || defaultSettings)
        );
    }

    // Revalidate all open text documents
    documents.all().forEach(validateTextDocument);
});

function getDocumentSettings(resource: string): Thenable<ExampleSettings> {
    if (!hasConfigurationCapability) {
        return Promise.resolve(globalSettings);
    }
    let result = documentSettings.get(resource);
    if (!result) {
        result = connection.workspace.getConfiguration({
            scopeUri: resource,
            section: "languageServerExample",
        });
        documentSettings.set(resource, result);
    }
    return result;
}

// Only keep settings for open documents
documents.onDidClose((e) => {
    documentSettings.delete(e.document.uri);
});

// The content of a text document has changed. This event is emitted
// when the text document first opened or when its content has changed.
documents.onDidChangeContent((change) => {
    validateTextDocument(change.document);
});

async function validateTextDocument(textDocument: TextDocument): Promise<void> {
    // In this simple example we get the settings for every validate run.
    const settings = await getDocumentSettings(textDocument.uri);

    // The validator creates diagnostics for all uppercase words length 2 and more
    const text = textDocument.getText();
    const pattern = /\b[A-Z]{2,}\b/g;
    let m: RegExpExecArray | null;

    let problems = 0;
    const diagnostics: Diagnostic[] = [];
    while (
        (m = pattern.exec(text)) &&
        problems < settings.maxNumberOfProblems
    ) {
        problems++;
        const diagnostic: Diagnostic = {
            severity: DiagnosticSeverity.Warning,
            range: {
                start: textDocument.positionAt(m.index),
                end: textDocument.positionAt(m.index + m[0].length),
            },
            message: `${m[0]} is all uppercase.`,
            source: "ex",
        };
        if (hasDiagnosticRelatedInformationCapability) {
            diagnostic.relatedInformation = [
                {
                    location: {
                        uri: textDocument.uri,
                        range: Object.assign({}, diagnostic.range),
                    },
                    message: "Spelling matters",
                },
                {
                    location: {
                        uri: textDocument.uri,
                        range: Object.assign({}, diagnostic.range),
                    },
                    message: "Particularly for names",
                },
            ];
        }
        diagnostics.push(diagnostic);
    }

    // Send the computed diagnostics to VSCode.
    connection.sendDiagnostics({ uri: textDocument.uri, diagnostics });
}

connection.onDidChangeWatchedFiles((_change) => {
    // Monitored files have change in VSCode
    connection.console.log("We received a file change event");
});

connection.onCompletion(
    (_textDocumentPosition: TextDocumentPositionParams): CompletionItem[] => {
        // The pass parameter contains the position of the text document in
        // which code complete got requested. For the example we ignore this
        // info and always provide the same completion items.
        return [
            { label: "event", kind: CompletionItemKind.Keyword, data: 1 },
            { label: "macro", kind: CompletionItemKind.Keyword, data: 2 },
            { label: "automacro", kind: CompletionItemKind.Keyword, data: 3 },
            { label: "stop", kind: CompletionItemKind.Keyword, data: 4 },
            { label: "pause", kind: CompletionItemKind.Keyword, data: 5 },
            { label: "resume", kind: CompletionItemKind.Keyword, data: 6 },
            { label: "call", kind: CompletionItemKind.Keyword, data: 7 },
            { label: "map", kind: CompletionItemKind.Keyword, data: 8 },
            { label: "mapchange", kind: CompletionItemKind.Keyword, data: 9 },
            { label: "class", kind: CompletionItemKind.Keyword, data: 10 },
            { label: "timeout", kind: CompletionItemKind.Keyword, data: 11 },
            { label: "delay", kind: CompletionItemKind.Keyword, data: 12 },
            { label: "run-once", kind: CompletionItemKind.Keyword, data: 13 },
            { label: "disabled", kind: CompletionItemKind.Keyword, data: 14 },
            { label: "spell", kind: CompletionItemKind.Keyword, data: 15 },
            { label: "notMonster", kind: CompletionItemKind.Keyword, data: 16 },
            { label: "pm", kind: CompletionItemKind.Keyword, data: 17 },
            { label: "pubm", kind: CompletionItemKind.Keyword, data: 18 },
            { label: "system", kind: CompletionItemKind.Keyword, data: 19 },
            { label: "guild", kind: CompletionItemKind.Keyword, data: 20 },
            { label: "party", kind: CompletionItemKind.Keyword, data: 21 },
            { label: "console", kind: CompletionItemKind.Keyword, data: 22 },
            { label: "overrideAI", kind: CompletionItemKind.Keyword, data: 23 },
            { label: "orphan", kind: CompletionItemKind.Keyword, data: 24 },
            {
                label: "macro_delay",
                kind: CompletionItemKind.Keyword,
                data: 25,
            },
            { label: "hook", kind: CompletionItemKind.Keyword, data: 26 },
            { label: "priority", kind: CompletionItemKind.Keyword, data: 27 },
            { label: "exclusive", kind: CompletionItemKind.Keyword, data: 28 },
            {
                label: "playerguild",
                kind: CompletionItemKind.Keyword,
                data: 29,
            },
            { label: "eval", kind: CompletionItemKind.Keyword, data: 30 },
            { label: "whenGround", kind: CompletionItemKind.Keyword, data: 31 },
            { label: "areaSpell", kind: CompletionItemKind.Keyword, data: 32 },
            { label: "set", kind: CompletionItemKind.Keyword, data: 33 },
            { label: "save", kind: CompletionItemKind.Keyword, data: 34 },
            { label: "monster", kind: CompletionItemKind.Keyword, data: 35 },
            {
                label: "aggressives",
                kind: CompletionItemKind.Keyword,
                data: 36,
            },
            { label: "location", kind: CompletionItemKind.Keyword, data: 37 },
            { label: "var", kind: CompletionItemKind.Keyword, data: 38 },
            { label: "varvar", kind: CompletionItemKind.Keyword, data: 39 },
            { label: "base", kind: CompletionItemKind.Keyword, data: 40 },
            { label: "job", kind: CompletionItemKind.Keyword, data: 41 },
            { label: "hp", kind: CompletionItemKind.Keyword, data: 42 },
            { label: "sp", kind: CompletionItemKind.Keyword, data: 43 },
            { label: "spirit", kind: CompletionItemKind.Keyword, data: 44 },
            { label: "weight", kind: CompletionItemKind.Keyword, data: 45 },
            { label: "cartweight", kind: CompletionItemKind.Keyword, data: 46 },
            { label: "soldout", kind: CompletionItemKind.Keyword, data: 47 },
            { label: "zeny", kind: CompletionItemKind.Keyword, data: 48 },
            { label: "cash", kind: CompletionItemKind.Keyword, data: 49 },
            { label: "player", kind: CompletionItemKind.Keyword, data: 50 },
            { label: "equipped", kind: CompletionItemKind.Keyword, data: 51 },
            { label: "status", kind: CompletionItemKind.Keyword, data: 52 },
            { label: "inventory", kind: CompletionItemKind.Keyword, data: 53 },
            { label: "storage", kind: CompletionItemKind.Keyword, data: 54 },
            { label: "shop", kind: CompletionItemKind.Keyword, data: 55 },
            { label: "cart", kind: CompletionItemKind.Keyword, data: 56 },
            { label: "localtime", kind: CompletionItemKind.Keyword, data: 57 },
            { label: "npc", kind: CompletionItemKind.Keyword, data: 58 },
            { label: "store", kind: CompletionItemKind.Keyword, data: 59 },
            { label: "venderitem", kind: CompletionItemKind.Keyword, data: 60 },
            {
                label: "venderprice",
                kind: CompletionItemKind.Keyword,
                data: 61,
            },
            {
                label: "venderamount",
                kind: CompletionItemKind.Keyword,
                data: 62,
            },
            { label: "random", kind: CompletionItemKind.Keyword, data: 63 },
            { label: "rand", kind: CompletionItemKind.Keyword, data: 64 },
            { label: "invamount", kind: CompletionItemKind.Keyword, data: 65 },
            { label: "cartamount", kind: CompletionItemKind.Keyword, data: 66 },
            { label: "shopamount", kind: CompletionItemKind.Keyword, data: 67 },
            { label: "storamount", kind: CompletionItemKind.Keyword, data: 68 },
            { label: "vender", kind: CompletionItemKind.Keyword, data: 69 },
            { label: "config", kind: CompletionItemKind.Keyword, data: 70 },
            { label: "arg", kind: CompletionItemKind.Keyword, data: 71 },
            { label: "listitem", kind: CompletionItemKind.Keyword, data: 72 },
            { label: "nick", kind: CompletionItemKind.Keyword, data: 73 },
            { label: "listlenght", kind: CompletionItemKind.Keyword, data: 74 },
        ];
    }
);

connection.onCompletionResolve((item: CompletionItem): CompletionItem => {
    if (item.data === 1) {
        item.detail = "Event keyword";
        item.documentation = "Marks the beginning of an event block.";
    } else if (item.data === 2) {
        item.detail = "Macro keyword";
        item.documentation = "Marks the beginning of a macro block.";
    } else if (item.data === 3) {
        item.detail = "Automacro keyword";
        item.documentation = "Marks the beginning of an automacro block.";
    } else if (item.data === 4) {
        item.detail = "Stop keyword";
        item.documentation = "Stops the current macro.";
    } else if (item.data === 5) {
        item.detail = "Pause keyword";
        item.documentation = "Pauses the current macro.";
    } else if (item.data === 6) {
        item.detail = "Resume keyword";
        item.documentation = "Resumes the current macro.";
    } else if (item.data === 7) {
        item.detail = "Call keyword";
        item.documentation = "Calls another macro.";
    } else if (item.data >= 8 && item.data <= 74) {
        item.detail = "Automacro Parameter";
        switch (item.data) {
            case 8:
                item.documentation = "Check current map.";
                break;
            case 9:
                item.documentation = "Check if map has changed.";
                break;
            case 10:
                item.documentation = "Check player's job class.";
                break;
            case 11:
                item.documentation = "Re-check timeout for automacro.";
                break;
            case 12:
                item.documentation = "Delay before the macro starts.";
                break;
            case 13:
                item.documentation = "Run automacro only once.";
                break;
            case 14:
                item.documentation = "Disable automacro.";
                break;
            case 15:
                item.documentation = "Check for spell casting.";
                break;
            case 16:
                item.documentation = "Disallow monsters other than specified.";
                break;
            case 17:
                item.documentation = "Check for private message.";
                break;
            case 18:
                item.documentation = "Check for public chat.";
                break;
            case 19:
                item.documentation = "Check for system chat.";
                break;
            case 20:
                item.documentation = "Check for guild chat.";
                break;
            case 21:
                item.documentation = "Check for party chat.";
                break;
            case 22:
                item.documentation = "Check for console message.";
                break;
            case 23:
                item.documentation = "Override AI.";
                break;
            case 24:
                item.documentation = "Orphan handling method.";
                break;
            case 25:
                item.documentation = "Default macro delay.";
                break;
            case 26:
                item.documentation = "Check for OpenKore hook.";
                break;
            case 27:
                item.documentation = "Automacro priority.";
                break;
            case 28:
                item.documentation = "Is macro interruptible.";
                break;
            case 29:
                item.documentation = "Check player guilds.";
                break;
            case 30:
                item.documentation = "Evaluate a perl expression.";
                break;
            case 31:
                item.documentation = "Check for ground statuses.";
                break;
            case 32:
                item.documentation = "Check for area spell.";
                break;
            case 33:
                item.documentation = "Set a variable.";
                break;
            case 34:
                item.documentation = "Save hook arguments.";
                break;
            case 35:
                item.documentation = "Check for monster on screen.";
                break;
            case 36:
                item.documentation = "Check for aggressives.";
                break;
            case 37:
                item.documentation = "Check player's location.";
                break;
            case 38:
                item.documentation = "Check variable/value.";
                break;
            case 39:
                item.documentation = "Check nested variable/value.";
                break;
            case 40:
                item.documentation = "Check base level.";
                break;
            case 41:
                item.documentation = "Check job level.";
                break;
            case 42:
                item.documentation = "Check player's HP.";
                break;
            case 43:
                item.documentation = "Check player's SP.";
                break;
            case 44:
                item.documentation = "Check spirit spheres.";
                break;
            case 45:
                item.documentation = "Check player's weight.";
                break;
            case 46:
                item.documentation = "Check cart weight.";
                break;
            case 47:
                item.documentation = "Check sold out shop slots.";
                break;
            case 48:
                item.documentation = "Check player's zeny.";
                break;
            case 49:
                item.documentation = "Check player's cash.";
                break;
            case 50:
                item.documentation = "Check for player name near.";
                break;
            case 51:
                item.documentation = "Check equipment.";
                break;
            case 52:
                item.documentation = "Check player's status.";
                break;
            case 53:
                item.documentation = "Check item amount in inventory.";
                break;
            case 54:
                item.documentation = "Check item amount in storage.";
                break;
            case 55:
                item.documentation = "Check item amount in shop.";
                break;
            case 56:
                item.documentation = "Check item amount in cart.";
                break;
            case 57:
                item.documentation = "Check local time.";
                break;
            case 58:
                item.documentation = "Interact with an NPC.";
                break;
            case 59:
                item.documentation = "Open storage.";
                break;
            case 60:
                item.documentation = "Vending item.";
                break;
            case 61:
                item.documentation = "Vending price.";
                break;
            case 62:
                item.documentation = "Vending amount.";
                break;
            case 63:
                item.documentation = "Get a random number.";
                break;
            case 64:
                item.documentation = "Get a random number in a range.";
                break;
            case 65:
                item.documentation = "Get inventory amount.";
                break;
            case 66:
                item.documentation = "Get cart amount.";
                break;
            case 67:
                item.documentation = "Get shop amount.";
                break;
            case 68:
                item.documentation = "Get storage amount.";
                break;
            case 69:
                item.documentation = "Interact with a vending shop.";
                break;
            case 70:
                item.documentation = "Get a configuration value.";
                break;
            case 71:
                item.documentation = "Get an argument from a list.";
                break;
            case 72:
                item.documentation = "Get an item from a list.";
                break;
            case 73:
                item.documentation = "Get a player's nickname.";
                break;
            case 74:
                item.documentation = "Get the length of a list.";
                break;
        }
    }
    return item;
});

// Make the text document manager listen on the connection
// for open, change and close text document events
documents.listen(connection);

// Listen on the connection
connection.listen();
