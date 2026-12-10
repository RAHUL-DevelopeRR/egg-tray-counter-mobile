"""Read arrays of boxes on stdin. Return the October separator's upper segments."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from app.vision.stack_separation import separate_stacks


def upper_boxes(boxes):
    stacks = separate_stacks(boxes)["stacks"]
    return sorted(i for stack in stacks if stack["depth"] == "set_back_partial"
                  for i in stack["box_indices"])


if __name__ == "__main__":
    json.dump([upper_boxes(boxes) for boxes in json.load(sys.stdin)], sys.stdout)
