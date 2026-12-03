import { HOME_PATH } from "../../filesystem/seed.js";

const OPERATORS = ["&&", "||", ">>", ";", "|", "<", ">"];
const GLOB_CHARS = new Set(["*", "?", "[", "]"]);

function parserError(message) {
  return { chains: [], error: message };
}

function readVariable(input, index, env) {
  if (input[index + 1] === "(") throw new Error("Command substitution is not supported in the virtual shell.");
  if (input[index + 1] === "{") {
    const end = input.indexOf("}", index + 2);
    if (end < 0) throw new Error("Unclosed variable expansion.");
    const name = input.slice(index + 2, end);
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`Invalid variable name: ${name}`);
    return { value: String(env[name] ?? ""), end: end + 1 };
  }
  const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input.slice(index + 1));
  if (!match) return { value: "$", end: index + 1 };
  return { value: String(env[match[0]] ?? ""), end: index + 1 + match[0].length };
}

function tokenize(input, { env = {}, cwd = HOME_PATH } = {}) {
  const tokens = [];
  let index = 0;
  let value = "";
  let globPattern = "";
  let activeGlob = false;
  let quoted = false;
  const quoteKinds = new Set();
  let rawStart = 0;
  let tokenActive = false;
  let quoteMode = null;

  const append = (text, { globEligible = false, literalWildcard = false } = {}) => {
    value += text;
    for (const char of text) {
      if (GLOB_CHARS.has(char) && globEligible) {
        activeGlob = true;
        globPattern += char;
      } else {
        globPattern += GLOB_CHARS.has(char) && literalWildcard ? `\\${char}` : char;
      }
    }
    tokenActive = true;
  };
  const flushWord = (end) => {
    if (!tokenActive) return;
    const quote = quoteKinds.size === 0 ? null : quoteKinds.size === 1 ? [...quoteKinds][0] : "mixed";
    tokens.push({
      type: "word", value, raw: input.slice(rawStart, end), quoted, quote,
      glob: activeGlob, globPattern,
    });
    value = "";
    globPattern = "";
    activeGlob = false;
    quoted = false;
    quoteKinds.clear();
    tokenActive = false;
  };

  while (index < input.length) {
    const char = input[index];
    if (quoteMode === "single") {
      if (char === "'") {
        quoteMode = null;
        index += 1;
      } else {
        append(char);
        index += 1;
      }
      continue;
    }
    if (quoteMode === "double") {
      if (char === '"') {
        quoteMode = null;
        index += 1;
        continue;
      }
      if (char === "\\") {
        if (index + 1 >= input.length) throw new Error("Trailing escape in double-quoted word.");
        const next = input[index + 1];
        if (["$", "\\", '"', "\n"].includes(next)) {
          append(next, { literalWildcard: true });
          index += 2;
        } else {
          append(`\\${next}`);
          index += 2;
        }
        continue;
      }
      if (char === "$") {
        const expansion = readVariable(input, index, env);
        append(expansion.value);
        index = expansion.end;
        continue;
      }
      if (char === "`") throw new Error("Backtick command substitution is not supported in the virtual shell.");
      append(char);
      index += 1;
      continue;
    }

    if (char === " " || char === "\t" || char === "\n" || char === "\r") {
      flushWord(index);
      index += 1;
      continue;
    }
    if (char === "\\") {
      if (index + 1 >= input.length) throw new Error("Trailing escape in command.");
      if (!tokenActive) rawStart = index;
      append(input[index + 1], { literalWildcard: true });
      quoted = true;
      index += 2;
      continue;
    }
    if (char === "'" || char === '"') {
      if (!tokenActive) rawStart = index;
      quoteMode = char === "'" ? "single" : "double";
      quoteKinds.add(quoteMode);
      quoted = true;
      tokenActive = true;
      index += 1;
      continue;
    }
    if (char === "`") throw new Error("Backtick command substitution is not supported in the virtual shell.");
    if (char === "(" || char === ")") throw new Error("Subshell syntax is not supported in the virtual shell.");
    if (char === "&" && input[index + 1] !== "&") throw new Error("Background commands are not supported in the virtual shell.");
    if (char === "$") {
      if (!tokenActive) rawStart = index;
      const expansion = readVariable(input, index, env);
      append(expansion.value, { globEligible: true });
      index = expansion.end;
      continue;
    }
    if (char === "~" && !tokenActive && (input[index + 1] === "/" || /[\s;|&<>]|$/.test(input[index + 1] ?? ""))) {
      rawStart = index;
      append(String(env.HOME ?? HOME_PATH));
      index += 1;
      continue;
    }

    const operator = OPERATORS.find((candidate) => input.startsWith(candidate, index));
    if (operator) {
      flushWord(index);
      tokens.push({ type: "operator", value: operator, raw: operator });
      index += operator.length;
      continue;
    }
    if (!tokenActive) rawStart = index;
    append(char, { globEligible: true });
    index += 1;
  }

  if (quoteMode) throw new Error(`Unclosed ${quoteMode} quote.`);
  flushWord(input.length);
  return tokens;
}

function expandSimpleAlias(words, aliases) {
  if (!words.length || words[0].quote || typeof aliases?.[words[0].value] !== "string") return words;
  let expanded = words;
  const seen = new Set();
  for (let depth = 0; depth < 8; depth += 1) {
    const first = expanded[0];
    const replacement = first && !first.quote ? aliases?.[first.value] : null;
    if (typeof replacement !== "string") break;
    if (seen.has(first.value)) throw new Error(`Alias loop detected: ${first.value}`);
    seen.add(first.value);
    const aliasTokens = tokenize(replacement);
    if (aliasTokens.some((token) => token.type === "operator")) {
      throw new Error("Aliases may contain words only; shell operators are not supported in aliases.");
    }
    expanded = [...aliasTokens, ...expanded.slice(1)];
  }
  return expanded;
}

export function parseShell(input, { env = {}, cwd = HOME_PATH, aliases = {} } = {}) {
  if (typeof input !== "string") return parserError("Command input must be text.");
  if (input.length > 16_384) return parserError("Command input exceeds the 16 KiB virtual-shell limit.");
  if (!input.trim()) return { chains: [], error: null };

  let tokens;
  try {
    tokens = tokenize(input, { env: { HOME: cwd === "/" ? HOME_PATH : cwd, ...env }, cwd });
    if (tokens.length > 2048) return parserError("Command contains too many tokens.");
  } catch (error) {
    return parserError(error.message);
  }

  const chains = [];
  let currentOperator = null;
  let pipeline = [];
  let command = { argv: [], tokenMeta: [], stdinPath: null, stdoutPath: null, append: false };
  let commandCount = 0;
  let expectsRedirectionTarget = null;

  const finishCommand = () => {
    if (!command.argv.length) throw new Error("A shell operator must follow a command.");
    pipeline.push(command);
    commandCount += 1;
    command = { argv: [], tokenMeta: [], stdinPath: null, stdoutPath: null, append: false };
  };
  const finishChain = (operator) => {
    finishCommand();
    chains.push({ operator: currentOperator, pipeline });
    if (chains.length > 64) throw new Error("A single input may contain at most 64 commands.");
    currentOperator = operator;
    pipeline = [];
  };

  try {
    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (expectsRedirectionTarget) {
        if (token.type !== "word") throw new Error(`Expected a path after ${expectsRedirectionTarget}.`);
        if (expectsRedirectionTarget === "<") {
          if (command.stdinPath !== null) throw new Error("A command may have only one input redirection.");
          command.stdinPath = token.value;
        } else {
          if (command.stdoutPath !== null) throw new Error("A command may have only one output redirection.");
          command.stdoutPath = token.value;
          command.append = expectsRedirectionTarget === ">>";
        }
        expectsRedirectionTarget = null;
        continue;
      }
      if (token.type === "operator") {
        if (token.value === "<" || token.value === ">" || token.value === ">>") {
          if (!command.argv.length) throw new Error("Redirection must be attached to a command.");
          expectsRedirectionTarget = token.value;
        } else if (token.value === "|") {
          finishCommand();
        } else {
          finishChain(token.value);
        }
        continue;
      }
      const activeWords = command.argv.length === 0 ? expandSimpleAlias([token], aliases) : [token];
      for (const word of activeWords) {
        command.argv.push(word.value);
        command.tokenMeta.push({
          value: word.value,
          raw: word.raw,
          quote: word.quote,
          quoted: word.quoted,
          glob: word.glob,
          globPattern: word.globPattern,
        });
      }
    }
    if (expectsRedirectionTarget) throw new Error(`Expected a path after ${expectsRedirectionTarget}.`);
    if (command.argv.length) finishCommand();
    else if (pipeline.length) throw new Error("A pipe must be followed by a command.");
    else if (chains.length && ["&&", "||"].includes(currentOperator)) throw new Error(`Expected a command after ${currentOperator}.`);
    if (pipeline.length) chains.push({ operator: currentOperator, pipeline });
    else if (!chains.length) return { chains: [], error: null };
    if (commandCount > 64) return parserError("A single input may contain at most 64 commands.");
    return { chains, error: null };
  } catch (error) {
    return parserError(error.message);
  }
}
