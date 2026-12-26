# Third-party notices — Emlet text

Emlet and original Basedwon software retain the Emlet License v1.0 in
LICENSE. Its additional restrictions apply to our own code only. They do
not restrict the rights granted under separately applicable third-party
licenses, including use, modification and redistribution of licensed
third-party materials.

The selected XS/MD/LG models were built from text-query embeddings from
EmbeddingGemma 2 by Google DeepMind, through onnx-community/embeddinggemma-2-ONNX
(revision daa72c51243991dfcaf9f9137d2c573d8f7790c0). The upstream model and
that exact conversion identify Apache 2.0. See LICENSE-APACHE-2.0.txt and
https://huggingface.co/google/embeddinggemma-2. Emlet contains modified,
compressed word representations and synthesis/runtime assets, not a
redistribution of the teacher ONNX weights.

The Emlet vocabulary is Basedwon's curated approximately 65,000-word
vocabulary, developed over roughly a month. A Peter Norvig frequency
candidate list (https://www.norvig.com/ngrams/) was subsequently used
to recover candidate spellings for pre-existing authenticated Emlet
ROM slots. Credit the recovery source without implying that the
original vocabulary was copied wholesale from it. The shipping
vocabulary is a compact shared word/slot catalog; it is not the
original Norvig corpus file. No raw training, personal conversations,
teacher caches, source articles, training images or Emlet database are
provided. The release descriptor records the current distribution terms.
The numerical ROMs retain historical private-custody metadata as part
of their authenticated model identity; the release descriptor and
applicable licenses govern distribution of the selected release.
