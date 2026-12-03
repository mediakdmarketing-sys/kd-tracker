'use strict';

exports.up = async function up(knex) {
  await knex.schema.alterTable('employees', (t) => {
    t.jsonb('sidebar_prefs').nullable().defaultTo(null);
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('employees', (t) => {
    t.dropColumn('sidebar_prefs');
  });
};
