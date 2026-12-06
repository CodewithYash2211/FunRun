-- Aggregate diagnostics only. Run with a read-only session on the intended database.
with valid as materialized (
  select id,owner,shape from funrun_game.territories
  where extensions.st_isvalid(shape,0) and not extensions.st_isempty(shape)
), hits as materialized (
  select a.owner=b.owner as same_owner,
    extensions.st_relate(a.shape,b.shape,'2********') as interiors_overlap,
    case when extensions.st_covers(a.shape,b.shape) then extensions.st_area(b.shape::extensions.geography)
         when extensions.st_covers(b.shape,a.shape) then extensions.st_area(a.shape::extensions.geography)
         else extensions.st_area(extensions.st_collectionextract(
           extensions.st_intersection(a.shape,b.shape),3)::extensions.geography) end as overlap_m2
  from valid a join valid b on a.id<b.id and a.shape OPERATOR(extensions.&&) b.shape
  where extensions.st_intersects(a.shape,b.shape)
)
select
  (select count(*) from funrun_game.territories) as territories,
  (select count(*) from funrun_game.territories)-(select count(*) from valid) as invalid_or_empty,
  count(*) filter (where not interiors_overlap) as shared_boundary_pairs,
  count(*) filter (where interiors_overlap and overlap_m2 <= 0.0001) as negligible_interior_pairs,
  coalesce(sum(overlap_m2) filter (where interiors_overlap and overlap_m2 <= 0.0001),0) as negligible_pair_m2,
  count(*) filter (where interiors_overlap and overlap_m2 = 0) as interior_pairs_with_empty_overlay,
  count(*) filter (where same_owner and overlap_m2 > 0.0001) as same_owner_overlaps,
  coalesce(sum(overlap_m2) filter (where same_owner and overlap_m2 > 0.0001),0) as same_owner_pair_m2,
  count(*) filter (where not same_owner and overlap_m2 > 0.0001) as rival_overlaps,
  coalesce(sum(overlap_m2) filter (where not same_owner and overlap_m2 > 0.0001),0) as rival_pair_m2,
  current_setting('transaction_isolation') as isolation,
  (select extversion from pg_extension where extname='postgis') as postgis
from hits;
