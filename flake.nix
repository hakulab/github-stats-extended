# ==================================================================================================
# github-stats-extended Development Flake
# ==================================================================================================

{
  description = "github-stats-extended development environment";

  nixConfig = {
    extra-substituters = [
      "https://cache.hakula.xyz"
    ];
    extra-trusted-public-keys = [
      "cache.hakula.xyz-1:QIKkBVb7KTMrX5owSjNM4cPF5qn7BmOqopdKbSfMHe0="
    ];
  };

  # ------------------------------------------------------------------------------------------------
  # Inputs
  # ------------------------------------------------------------------------------------------------
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";

    devkit = {
      url = "github:hakulab/devkit/v11";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  # ------------------------------------------------------------------------------------------------
  # Outputs
  # ------------------------------------------------------------------------------------------------
  outputs =
    {
      nixpkgs,
      devkit,
      ...
    }:
    devkit.lib.eachSystem devkit.lib.systems (
      system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
        dk = devkit.lib.mkLib pkgs;

        # ------------------------------------------------------------------------------------------
        # Pre-commit Hooks
        # ------------------------------------------------------------------------------------------
        preCommit = dk.preCommit {
          src = ./.;
          hooks = {
            cspell.enable = false;
            dprint.enable = false;
            editorconfig-checker.enable = false;
            end-of-file-fixer.enable = false;
            markdownlint-cli2.enable = false;
            taplo.enable = true;
            trim-trailing-whitespace.enable = false;
          };
        };
      in
      {
        # ------------------------------------------------------------------------------------------
        # Dev Shell
        # ------------------------------------------------------------------------------------------
        devShells.default = pkgs.mkShell {
          name = "github-stats-extended-dev";

          inputsFrom = [ preCommit ];

          packages = [
            pkgs.nodejs_24
            dk.nodeToolchain.pnpm
          ];
        };

        # ------------------------------------------------------------------------------------------
        # Formatter
        # ------------------------------------------------------------------------------------------
        formatter = pkgs.nixfmt-tree;
      }
    );
}
