/** Conteúdo de `~/.bashrc`, o arquivo oculto que aparece com `ls -a`. */
export const bashrc = String.raw`
export NAME="Rafael Veloso Lino"
export PROFESSION="Software Engineer"
export LOCATION="São Paulo, Brazil"
export SHELL="fish"
export EDITOR="nvim"
export DESKTOP="KDE Plasma"

# Neurodivergent by nature.
# Engineer by profession.
# Geek by choice.
# Economics student in the making.

alias curiosity="never stop learning"
alias motivation="understanding how things work"
alias optimization="there must be a better way"
`.slice(1, -1);
