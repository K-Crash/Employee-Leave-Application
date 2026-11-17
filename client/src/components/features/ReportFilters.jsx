import React from 'react';
import FormField from '../ui/FormField';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { CEIT_DEPARTMENTS } from './dateFormatters';

export default function ReportFilters({
  filters,
  leaveTypes = [],
  employees = [],
  onChange,
  onReset,
}) {
  return (
    <div className="filter-bar no-print" role="search" aria-label="Report filters">
      <FormField id="rep-from" label="Start Date From">
        <Input
          id="rep-from"
          type="date"
          value={filters.from}
          onChange={(e) => onChange({ ...filters, from: e.target.value })}
        />
      </FormField>

      <FormField id="rep-to" label="End Date To">
        <Input
          id="rep-to"
          type="date"
          value={filters.to}
          onChange={(e) => onChange({ ...filters, to: e.target.value })}
        />
      </FormField>

      <FormField id="rep-status" label="Application Status">
        <Select
          id="rep-status"
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </Select>
      </FormField>

      <FormField id="rep-type" label="Leave Type">
        <Select
          id="rep-type"
          value={filters.leaveType}
          onChange={(e) => onChange({ ...filters, leaveType: e.target.value })}
        >
          <option value="">All Leave Types</option>
          {leaveTypes.map((lt) => (
            <option key={lt._id} value={lt._id}>
              {lt.typeName}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField id="rep-dept" label="Department">
        <Select
          id="rep-dept"
          value={filters.department}
          onChange={(e) => onChange({ ...filters, department: e.target.value })}
        >
          <option value="">All CEIT Departments</option>
          {CEIT_DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField id="rep-emp" label="Employee">
        <Select
          id="rep-emp"
          value={filters.employee}
          onChange={(e) => onChange({ ...filters, employee: e.target.value })}
        >
          <option value="">All Employees</option>
          {employees.map((emp) => (
            <option key={emp._id} value={emp._id}>
              {emp.name}
            </option>
          ))}
        </Select>
      </FormField>

      <div>
        <Button variant="secondary" block onClick={onReset}>
          Reset Filters
        </Button>
      </div>
    </div>
  );
}
