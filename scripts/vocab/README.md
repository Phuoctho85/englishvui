# Nhập từ vựng -> src/vocab.json

1. Tải nguồn vào `scripts/vocab/src_data/` (không commit):
   - `cefrj.csv`: https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/cefrj-vocabulary-profile-1.5.csv
   - `cmudict.dict`: https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict
   - `pairs.json`: cặp câu Anh–Việt Tatoeba, chạy `python scripts/vocab/make_pairs.py` sau khi tải `vie_sentences.tsv.bz2`, `vie-eng_links.tsv.bz2`, `eng_sentences.tsv.bz2` (https://downloads.tatoeba.org/exports/per_language/)
2. Sửa `vocab_src.txt` (`#id|Tên chủ đề|icon`, rồi `từ|nghĩa|emoji`), câu tự viết ở `examples_extra.txt`.
3. `PYTHONIOENCODING=utf-8 python scripts/vocab/build_vocab.py src/vocab.json`
