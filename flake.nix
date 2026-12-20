{
  description = "ecsf nix env";

  outputs = { self, nixpkgs }:
  let
    system = "x86_64-linux";
    pkgs = nixpkgs.legacyPackages.${system};
    in
    {
      devShells.${system}.default =
        pkgs.mkShell {
          packages = with pkgs; [
            biome
            bun
            gh
            jq
            nodejs_24
            pnpm
            prettier
            stylelint
            typescript
            typescript-language-server
            vscode-langservers-extracted
            yaml-language-server
            yq
          ];
        };
    };
}
