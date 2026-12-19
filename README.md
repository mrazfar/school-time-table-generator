# School Timetable (WordPress Plugin)

A WordPress plugin for creating, editing, and displaying school timetables. It includes a visual timetable editor, shortcode support, mobile-friendly views, and printing options.

## Installation

1. In your WordPress dashboard, go to **Plugins > Add New Plugin > Upload Plugin**.
2. Upload the plugin ZIP file, install it, and click **Activate**.
3. A page titled **Jadual Waktu** (Timetable) is automatically created with the shortcode:

   ```text
   [senarai_jadual_waktu]
   ```

## Create a Timetable

1. Go to **Jadual Waktu > Tambah Jadual** (Add Timetable).
2. Enter the **title** (displayed above the timetable), **subtitle**, and **footer text**.
3. Build your timetable using the **Editor Jadual** (Timetable Editor).

### Edit Cells

- Click **+** to add a cell.
- Click a cell to edit its subject, notes, teacher, custom time, merged columns, or color.
- Drag a cell to an empty slot to move it.
- Hold **Ctrl** or **Alt** while dragging to copy a cell.
- Drag a cell onto another occupied cell to swap their positions.

### Manage Columns

- Edit the column number or time directly in the column header.
- Use **‹** and **›** to reorder columns.
- Click **+ Lajur REHAT** (Add Break Column) to insert a break period.

## Shortcodes

### Display a Single Timetable

```text
[jadual_waktu id="123"]
```

Replace `123` with the timetable ID.

### Display a Searchable Timetable List

```text
[senarai_jadual_waktu per_page="12"]
```

Displays a list of timetables with title search. The `per_page` attribute controls how many timetables appear per page.

## Responsive Display and Controls

- **Mobile view:** The timetable switches to a day-by-day list on phones.
- **View controls:** Buttons above the timetable let visitors switch between **Jadual** (Timetable) and **Senarai** (List) views.
- **Print:** Use the **Cetak** (Print) button above the timetable to print it.

## Quick Start

1. Install and activate the plugin.
2. Create a timetable under **Jadual Waktu > Tambah Jadual**.
3. Add and arrange timetable cells, then save your timetable.
4. Display it using `[jadual_waktu id="123"]`, or use the automatically created **Jadual Waktu** page to show the timetable list.
