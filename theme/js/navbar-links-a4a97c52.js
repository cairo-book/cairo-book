(() => {
	const links = [
		{
			href: "https://cairo-lang.org",
			label: "Cairo Home",
			icon: "icons/Cairo_logo_500x500.png",
		},
		{
			href: "https://starknet.io",
			label: "Starknet",
			icon: "icons/SN_logo.png",
		},
	];

	const rightButtons = document.querySelector(
		"#mdbook-menu-bar .right-buttons",
	);
	rightButtons.prepend(
		...links.map(({ href, label, icon }) => {
			const link = document.createElement("a");
			link.className = "navbar-link";
			link.href = href;
			link.title = label;
			link.innerHTML = `<img src="${path_to_root}${icon}" alt=""><span>${label}</span>`;
			return link;
		}),
	);
})();
