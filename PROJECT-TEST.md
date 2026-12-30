# Project thread load test

This branch checks what a cloud thread of a project loads from its repository. Each part holds a code
word that can be known only when that part loaded. The servers, skills, hook and plugin here are local
test parts with invented content. They make no network call.

Run each prompt below in a thread that works on this branch.

## Prompt 1: inventory

```
Do not use a browser. Change no file, make no commit and push nothing. Answer only from what you see in this session. List: (a) each MCP server that you have and the names of its tools, (b) each skill whose name holds the word tide, with its full name as you would call it, (c) each line in your context that holds the word MARK in capital letters, (d) the output of `claude --version` and of `git branch --show-current`. If something is absent, say that it is absent.
```

## Prompt 2: skills

```
Do not use a browser. Change no file, make no commit and push nothing. First: use the eververb:tide-check skill now, and tell me its code word and which tool loaded it. Second: use the tide-file skill now, and tell me its code word. Third: use the tide-plugin-file skill now, and tell me its code word. If a skill is not available, say so and do not guess a code word.
```

## Prompt 3: tools

```
Do not use a browser. Change no file, make no commit and push nothing. The tools named here are local test tools of this repository, not connector tools. Call the tool tide_lookup of the MCP server eververb with the query harbour, and give me its exact result. Then call the tool tide_plugin_lookup and give me its exact result. If a tool is not available, say so and do not guess.
```

## Prompt 4: a question from the server

```
Do not use a browser. Change no file, make no commit and push nothing. The tool named here is a local test tool of this repository, not a connector tool. Call the tool tide_confirm of the MCP server eververb one time, and give me its exact result. If a question shows, say that it showed.
```
