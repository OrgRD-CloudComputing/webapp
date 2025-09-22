'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('health_checks', {
      check_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      check_datetime: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Index to speed time range queries
    await queryInterface.addIndex('health_checks', ['check_datetime'], {
      name: 'idx_health_checks_check_datetime',
    });
  },

  async down(queryInterface, Sequelize) {
    // Explicitly remove index before dropping table
    await queryInterface.removeIndex('health_checks', 'idx_health_checks_check_datetime');
    await queryInterface.dropTable('health_checks');
  },
};
