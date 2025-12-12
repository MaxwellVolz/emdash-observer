#!/usr/bin/env python3
"""
Process dash.csv data:
1. Sort by day
2. Group by day for d3 visualizations
3. Calculate derived metrics (em dash rates, etc.)
4. Output optimized JSON format
"""

import csv
import json
from collections import defaultdict
from datetime import datetime, timedelta

# Read the CSV data
data_by_day = defaultdict(lambda: {
    'count': 0,
    'dash': 0,
    'emdash': 0,
    'both': 0
})

print("Reading dash.csv...")
with open('dash.csv', 'r') as f:
    reader = csv.reader(f)
    for row in reader:
        day = int(row[0])
        type_field = row[1]
        count_val = int(row[2])
        data_by_day[day][type_field] = count_val

# Sort by day and create output structure
sorted_days = sorted(data_by_day.keys())
print(f"Date range: {sorted_days[0]} to {sorted_days[-1]} ({len(sorted_days)} unique days)")

# Convert to list format for JSON
output_data = []
for day in sorted_days:
    entry = data_by_day[day]

    # Calculate derived metrics
    total_comments = entry['count']
    dash_count = entry['dash']
    emdash_count = entry['emdash']
    both_count = entry['both']

    # Calculate rates (percentage of comments with em dashes)
    emdash_rate = (emdash_count / total_comments * 100) if total_comments > 0 else 0
    dash_rate = (dash_count / total_comments * 100) if total_comments > 0 else 0
    both_rate = (both_count / total_comments * 100) if total_comments > 0 else 0

    # Any dash usage (dash OR emdash OR both)
    any_dash = dash_count + emdash_count + both_count
    any_dash_rate = (any_dash / total_comments * 100) if total_comments > 0 else 0

    # Convert day number to actual date (days since Unix epoch)
    date = datetime(1970, 1, 1) + timedelta(days=day)

    output_data.append({
        'day': day,
        'date': date.strftime('%Y-%m-%d'),
        'count': total_comments,
        'dash': dash_count,
        'emdash': emdash_count,
        'both': both_count,
        'emdashRate': round(emdash_rate, 4),
        'dashRate': round(dash_rate / 100, 4),
        'bothRate': round(both_rate, 4),
        'anyDashRate': round(any_dash_rate / 100, 4)
    })

# Write sorted CSV
print("Writing sorted CSV to data/dash_sorted.csv...")
with open('processed_data/dash_sorted.csv', 'w', newline='') as f:
    writer = csv.writer(f)
    for day in sorted_days:
        entry = data_by_day[day]
        for type_field in ['count', 'dash', 'emdash', 'both']:
            writer.writerow([day, type_field, entry[type_field]])

# Write JSON
print("Writing JSON to data/emdashdata.json...")
with open('processed_data/processed.json', 'w') as f:
    json.dump({
        'data': output_data,
        'meta': {
            'totalDays': len(sorted_days),
            'startDate': output_data[0]['date'],
            'endDate': output_data[-1]['date'],
            'totalComments': sum(d['count'] for d in output_data)
        }
    }, f, indent=2)

# Generate summary statistics
total_comments = sum(d['count'] for d in output_data)
total_emdash = sum(d['emdash'] for d in output_data)
total_dash = sum(d['dash'] for d in output_data)
total_both = sum(d['both'] for d in output_data)

print("\n=== Summary Statistics ===")
print(f"Date range: {output_data[0]['date']} to {output_data[-1]['date']}")
print(f"Total days: {len(sorted_days)}")
print(f"Total comments: {total_comments:,}")
print(f"Comments with em dashes only: {total_emdash:,} ({total_emdash/total_comments*100:.2f}%)")
print(f"Comments with dashes only: {total_dash:,} ({total_dash/total_comments*100:.2f}%)")
print(f"Comments with both: {total_both:,} ({total_both/total_comments*100:.2f}%)")
print(f"Any dash usage: {total_emdash+total_dash+total_both:,} ({(total_emdash+total_dash+total_both)/total_comments*100:.2f}%)")

# Find trends
avg_early = sum(d['emdashRate'] for d in output_data[:len(output_data)//3]) / (len(output_data)//3)
avg_late = sum(d['emdashRate'] for d in output_data[-len(output_data)//3:]) / (len(output_data)//3)
print(f"\nEm dash rate trend:")
print(f"  Early period avg: {avg_early:.3f}%")
print(f"  Late period avg: {avg_late:.3f}%")
print(f"  Change: {'+' if avg_late > avg_early else ''}{avg_late - avg_early:.3f}%")

print("\nProcessing complete!")
print("Output files:")
print("  - data/dash_sorted.csv (sorted CSV)")
print("  - data/processed.json (optimized for d3)")
