alter table matches
  add column if not exists modality text not null default 'society',
  add column if not exists custom_rules text,
  add column if not exists invite_code text;

alter table matches drop constraint if exists matches_modality_check;
alter table matches add constraint matches_modality_check
  check (modality in ('futsal', 'society', 'campo'));

alter table matches drop constraint if exists matches_privacy_check;
alter table matches add constraint matches_privacy_check
  check (privacy in ('aberto', 'nota_minima', 'misto_feminino', 'somente_feminino', 'convidados', 'regras_proprias'));

create unique index if not exists matches_invite_code_uq
  on matches (invite_code) where invite_code is not null;

alter table match_players drop constraint if exists match_players_position_check;
alter table match_players add constraint match_players_position_check
  check (position in (
    'Goleiro', 'Fixo', 'Ala', 'Pivô',
    'Zagueiro', 'Lateral', 'Meia', 'Atacante',
    'Volante', 'Ponta',
    'Meia-Atacante', 'Zagueiro / Fixo', 'Atacante / Pivô'
  ));

alter table users drop constraint if exists users_preferred_position_check;
alter table users add constraint users_preferred_position_check
  check (preferred_position is null or preferred_position in (
    'Goleiro', 'Fixo', 'Ala', 'Pivô',
    'Zagueiro', 'Lateral', 'Meia', 'Atacante',
    'Volante', 'Ponta',
    'Meia-Atacante', 'Zagueiro / Fixo', 'Atacante / Pivô'
  ));
