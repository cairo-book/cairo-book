// mdBook only turns Rust blocks into playgrounds. This makes every Cairo block
// without `noplayground` runnable, using the in-browser Cairo runner in
// src/wasm/ (a Web Worker) instead of play.rust-lang.org.
(() => {
	const runnableBlocks = Array.from(
		document.querySelectorAll("pre > code.language-cairo:not(.noplayground)"),
	);
	if (runnableBlocks.length === 0) {
		return;
	}

	const runner = startRunner();

	for (const code of runnableBlocks) {
		const pre = code.parentElement;
		pre.classList.add("playground");

		let buttons = pre.querySelector(".buttons");
		if (!buttons) {
			buttons = document.createElement("div");
			buttons.className = "buttons";
			pre.prepend(buttons);
		}

		const playButton = document.createElement("button");
		playButton.className = "play-button";
		playButton.title = "Run this code";
		playButton.setAttribute("aria-label", playButton.title);
		playButton.innerHTML = document.getElementById("fa-play").innerHTML;
		playButton.addEventListener("click", () => runBlock(pre));
		buttons.prepend(playButton);
	}

	function startRunner() {
		const worker = new Worker(`${path_to_root}wasm/cairo_worker.js`, {
			type: "module",
		});
		const pending = new Map();
		let nextId = 0;
		let markReady;
		let markFailed;
		const ready = new Promise((resolve, reject) => {
			markReady = resolve;
			markFailed = reject;
		});

		worker.onmessage = ({ data }) => {
			if (data.type === "ready") {
				markReady();
			} else if (data.type === "error") {
				markFailed(new Error(data.error));
			} else if (data.type === "result") {
				const { resolve, reject } = pending.get(data.id);
				pending.delete(data.id);
				if (data.error) {
					reject(new Error(data.error));
				} else {
					resolve(data.response);
				}
			}
		};

		return {
			async run(code) {
				await ready;
				const id = nextId++;
				const request = {
					crate_name: "cairo_book_playground",
					files: { "lib.cairo": code },
					available_gas: 999999999,
					function: "::main",
				};
				return new Promise((resolve, reject) => {
					pending.set(id, { resolve, reject });
					worker.postMessage({ type: "run", id, request });
				});
			},
		};
	}

	async function runBlock(pre) {
		let result = pre.querySelector(".result");
		if (!result) {
			result = document.createElement("code");
			result.className = "result hljs language-bash";
			pre.append(result);
		}
		result.innerText = "Running...";
		result.classList.remove("result-no-output");

		let output;
		try {
			output = formatResponse(await runner.run(playground_text(pre)));
		} catch (error) {
			output = `Playground Communication: ${error.message}`;
		}

		if (output === "") {
			result.innerText = "No output";
			result.classList.add("result-no-output");
		} else {
			result.innerText = output;
		}
	}

	// Response shape: { success, panicked, values, stdout, gas_counter, diagnostics, error }
	function formatResponse(response) {
		const stdout = response.stdout?.trim() ?? "";
		const values = response.values ?? [];

		if (response.error) {
			const diagnostics = response.diagnostics?.trim() ?? "";
			return [diagnostics, response.error].filter(Boolean).join("\n\n");
		}
		if (response.panicked) {
			const panic =
				values.length > 0
					? `Run panicked: ${values.join(", ")}`
					: "Run panicked";
			return [stdout, panic].filter(Boolean).join("\n");
		}
		return [values.join(", "), stdout].filter(Boolean).join("\n");
	}
})();
